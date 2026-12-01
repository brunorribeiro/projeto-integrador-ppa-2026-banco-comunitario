import { app } from "./app.js";

const PORT = Number(process.env.PORT) || 3000;

app.listen(PORT, () => {
  console.log(`Banco Comunitário API rodando em http://localhost:${PORT}`);
});
