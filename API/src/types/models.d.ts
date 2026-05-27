import { Sequelize, Model, ModelStatic } from "sequelize";

declare module "../models/index.cjs" {
  const db: {
    sequelize: Sequelize;
    Sequelize: typeof Sequelize;
  } & Record<string, ModelStatic<Model>>;
  export default db;
}
