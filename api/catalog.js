import { catalogPayload, cors } from "./_core.js";
export default (req, res) => {
  cors(res);
  if (req.method === "OPTIONS") return res.status(204).end();
  return res.json(catalogPayload());
};
