#!/usr/bin/env bash

set -u

project_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
output_dir="$project_dir/public/product-photos"
force_refresh="${FORCE_REFRESH:-0}"

mkdir -p "$output_dir"

for research_file in "$@"; do
  jq -r 'to_entries[] | select(.value.match == "matched") | [.key, .value.imageUrl] | @tsv' "$research_file" |
  while IFS=$'\t' read -r sku image_url; do
    safe_sku="$(printf '%s' "$sku" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9-')"
    destination="$output_dir/$safe_sku.webp"

    if [[ -s "$destination" && "$force_refresh" != "1" ]]; then
      continue
    fi

    download_path="$(mktemp)"
    if curl --location --fail --silent --show-error --max-time 30 \
      --user-agent 'Mozilla/5.0 (compatible; BoutiqueLaDifferenceCatalog/1.0)' \
      "$image_url" --output "$download_path"; then
      conversion_path="$(mktemp "$output_dir/.${safe_sku}.XXXXXX.webp")"
      if ffmpeg -nostdin -loglevel error -y -i "$download_path" \
        -filter_complex "[0:v]scale=560:560:force_original_aspect_ratio=decrease,format=rgba[fg];color=c=white:s=600x600[bg];[bg][fg]overlay=(W-w)/2:(H-h)/2:format=auto,format=yuv420p[out]" \
        -map "[out]" -frames:v 1 -c:v libwebp -quality 86 "$conversion_path"; then
        mv -f "$conversion_path" "$destination"
      else
        rm -f "$conversion_path"
      fi
    fi
    rm -f "$download_path"
  done
done

find "$output_dir" -maxdepth 1 -type f -name '*.webp' -size +0c -printf '%f\n' | sort
