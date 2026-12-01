#!/usr/bin/env bash

set -u

project_dir="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
catalog_path="$project_dir/public/products.json"
output_dir="$project_dir/public/product-photos"

mkdir -p "$output_dir"

jq -r '.products[] | select(.imageStatus == "matched" and (.imageUrl | startswith("http"))) | [.id, .imageUrl] | @tsv' "$catalog_path" |
while IFS=$'\t' read -r sku image_url; do
  safe_sku="$(printf '%s' "$sku" | tr '[:upper:]' '[:lower:]' | tr -cd 'a-z0-9-')"
  destination="$output_dir/$safe_sku.webp"

  if [[ -s "$destination" ]]; then
    continue
  fi

  download_path="$(mktemp)"
  if curl --location --fail --silent --show-error --max-time 30 \
    --user-agent 'Mozilla/5.0 (compatible; BoutiqueLaDifferenceCatalog/1.0)' \
    "$image_url" --output "$download_path"; then
      ffmpeg -nostdin -loglevel error -y -i "$download_path" \
      -vf "scale=560:560:force_original_aspect_ratio=decrease,pad=600:600:(ow-iw)/2:(oh-ih)/2:color=white,format=yuv420p" \
      -c:v libwebp -quality 86 "$destination" || true
  fi
  rm -f "$download_path"
done

find "$output_dir" -maxdepth 1 -type f -name '*.webp' -size +0c -printf '%f\n' | sort
