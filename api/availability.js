import { checkAvailability, cors } from "./_core.js";
export default (req, res) => {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  const date = req.query.date || new Date().toISOString().slice(0, 10);
  const result = checkAvailability(date);
  return res.status(result.ok ? 200 : 400).json(result);
};
