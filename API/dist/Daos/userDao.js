import { createRequire as _createRequire } from "module";
const __require = _createRequire(import.meta.url);
const db = __require("../types/index.cjs");
const { User } = db;
export default {
    findAll: () => User.findAll(),
};
