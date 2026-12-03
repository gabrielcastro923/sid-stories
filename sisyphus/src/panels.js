const illustrations = import.meta.glob("./scenes/*.webp", {
  eager: true,
  import: "default",
});

export function panelImage(id) {
  const image = new Image();
  image.alt = ""; // The accompanying narration describes the scene.
  image.draggable = false;
  image.src = illustrations[`./scenes/${id}.webp`];
  return image;
}
