export function looksLikeAudioFile(file: File): boolean {
  if (file.type.startsWith("audio/")) {
    return true;
  }
  return /\.(mp3|wav|ogg|flac|m4a|aac)$/i.test(file.name);
}
