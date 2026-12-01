import { createApp } from "./app.js";
import { openDatabase } from "./shared/database.js";

const PORT = Number(process.env.PORT) || 3000;
const DATABASE_PATH = process.env.DATABASE_PATH ?? "data/banco-comunitario.db";

const db = openDatabase(DATABASE_PATH);

createApp(db).listen(PORT, () => {
  console.log(`Banco Comunitário API rodando em http://localhost:${PORT}`);
  console.log(`Banco de dados: ${DATABASE_PATH}`);
});
