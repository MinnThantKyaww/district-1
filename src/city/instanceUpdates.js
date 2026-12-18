// These batches rewrite a contiguous prefix each frame. A hidden batch may
// have a pending range from a previous frame, so replace it before uploading.
export function uploadActive(attribute, count) {
  if (!count) return;
  attribute.clearUpdateRanges();
  if (count < attribute.count) attribute.addUpdateRange(0, count * attribute.itemSize);
  attribute.needsUpdate = true;
}
