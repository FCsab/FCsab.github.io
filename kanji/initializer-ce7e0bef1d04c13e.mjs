export default function kanjilookupInitializer() {
  const progress = document.getElementById("progress");
  return {
    onStart: () => {},
    onProgress: ({ current, total }) => {
      if (progress && total) progress.value = Math.round((current / total) * 100);
    },
    onComplete: () => {},
    onSuccess: () => {},
    onFailure: (error) => {
      const loading = document.getElementById("loading_text");
      if (loading) loading.textContent = "failed to load kanjilookup — check your connection and reload";
      console.warn("kanjilookup wasm loading failed", error);
    },
  };
}
