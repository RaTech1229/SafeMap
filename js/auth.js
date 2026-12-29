const form = document.querySelector("form");
const message = document.querySelector("#message");

form.addEventListener("submit", function (event) {
  event.preventDefault();
  message.textContent = "The form works! We'll connect it to Supabase later.";
});