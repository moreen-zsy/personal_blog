import { Sequelize, Model, ModelStatic } from "sequelize";

declare const db: {
  sequelize: Sequelize;
  Sequelize: typeof Sequelize;
} & Record<string, ModelStatic<Model>>;

export = db;
