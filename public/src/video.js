document.getElementById("botao").addEventListener("click", async () => {
  document.getElementById("botao").remove();
  const video = document.createElement("video");

  video.src = "./assets/video.mp4";
  video.loop = true;
  video.controls = false;
  video.playsInline = true;
  video.muted = false;

  video.style.width = "100%";
  video.style.height = "100%";
  video.style.objectFit = "contain";

  document.body.appendChild(video);

  await video.play();
  await video.requestFullscreen();

  document.getElementById("botao").remove();
});
