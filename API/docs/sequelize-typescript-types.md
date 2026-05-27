# Sequelize + TypeScript 类型指南

## 核心类型

### Model 相关

| 类型 | 说明 | 使用场景 |
|------|------|----------|
| `Model` | 所有模型的基类 | 继承、类型约束 |
| `ModelStatic<M>` | 模型构造函数类型 | `hasMany`/`belongsTo` 的参数 |
| `ModelDefined<S, T>` | 已定义的模型类型 | 复杂泛型场景 |

```ts
import { Model, ModelStatic } from "sequelize";

// 模型类定义
class User extends Model {
  declare id: number;
  declare name: string;
}

// ModelStatic 表示 User 这个类本身（构造函数）
const UserModel: ModelStatic<User> = User;
```

### 属性声明（declare）

Sequelize 模型使用 `declare` 声明实例属性，**不需要初始化**：

```ts
class User extends Model {
  // ✅ 正确：declare 告诉 TS 这些属性由 Sequelize 注入
  declare id: number;
  declare name: string;
  declare email: string | null;
  declare createdAt: Date;

  // ❌ 错误：不要赋值
  // id: number = 0;
}
```

### 可选属性处理

数据库中可为 NULL 的字段，类型用联合类型：

```ts
class User extends Model {
  declare nickname: string | null;   // 数据库允许 NULL
  declare avatar: string | null;
  declare lastLoginAt: Date | null;
}
```

## 关联类型

### associate 方法的参数类型

```ts
import { Model, ModelStatic } from "sequelize";

class User extends Model {
  static associate(models: Record<string, ModelStatic<Model>>) {
    // models 包含所有已注册的模型
    User.hasMany(models.Article as ModelStatic<Model>, {
      foreignKey: "authorId",
      as: "articles",
    });
  }
}
```

### 为什么需要 `as ModelStatic<Model>`

`models` 对象中的值类型是 `ModelStatic<Model>`，但访问时是索引访问，TS 推断不够精确，需要类型断言：

```ts
// models.Article 的推断类型不够具体，需要断言
models.Article as ModelStatic<Model>
```

### 关联配置选项类型

```ts
User.hasMany(models.Article as ModelStatic<Model>, {
  foreignKey: "authorId",     // string: 外键字段名
  as: "articles",             // string: 查询别名
  onDelete: "CASCADE",        // string: 删除行为
  onUpdate: "CASCADE",        // string: 更新行为
});

Article.belongsTo(models.User as ModelStatic<Model>, {
  foreignKey: "authorId",
  as: "author",
});

// 多对多
Article.belongsToMany(models.Tag as ModelStatic<Model>, {
  through: "ArticleTags",     // string|Model: 中间表
  foreignKey: "articleId",    // 当前模型在中间表的外键
  otherKey: "tagId",          // 对方模型在中间表的外键
});
```

## 模型初始化选项

```ts
User.init(
  {
    // 属性定义...
  },
  {
    sequelize,              // Sequelize 实例（必需）
    modelName: "User",      // 模型名称
    tableName: "users",     // 表名（默认复数化）
    timestamps: true,       // 自动管理 createdAt/updatedAt
    underscored: true,      // 下划线命名（created_at）
    paranoid: false,        // 软删除（deletedAt）
    indexes: [              // 索引定义
      { unique: true, fields: ["username"], name: "uk_username" },
      { fields: ["email"], name: "idx_email" },
    ],
    comment: "用户表",       // 表注释
  }
);
```

## 字段类型定义

### 常用数据类型

```ts
import { DataTypes } from "sequelize";

{
  id: {
    type: DataTypes.BIGINT.UNSIGNED,  // 无符号大整数
    autoIncrement: true,
    primaryKey: true,
  },
  username: {
    type: DataTypes.STRING(50),       // VARCHAR(50)
    allowNull: false,
    unique: true,
  },
  bio: {
    type: DataTypes.TEXT,             // TEXT
    allowNull: true,
  },
  content: {
    type: DataTypes.LONGTEXT,         // LONGTEXT（MySQL）
  },
  status: {
    type: DataTypes.TINYINT,          // TINYINT
    allowNull: false,
    defaultValue: 1,
    comment: "0-禁用, 1-正常",
  },
  viewCount: {
    type: DataTypes.INTEGER,          // INT
    allowNull: false,
    defaultValue: 0,
  },
  price: {
    type: DataTypes.DECIMAL(10, 2),   // DECIMAL(10,2)
  },
  isTop: {
    type: DataTypes.BOOLEAN,          // BOOLEAN/TINYINT(1)
    defaultValue: false,
  },
  publishedAt: {
    type: DataTypes.DATE,             // DATETIME
    allowNull: true,
  },
  configValue: {
    type: DataTypes.JSON,             // JSON
  },
}
```

### 字段命名映射

数据库下划线命名 ↔ TS 驼峰命名：

```ts
{
  lastLoginAt: {
    type: DataTypes.DATE,
    field: "last_login_at",   // 数据库实际字段名
  },
  createdAt: {
    type: DataTypes.DATE,
    field: "created_at",
  },
}
```

配合 `underscored: true` 选项，Sequelize 会自动转换：
- `createdAt` → `created_at`
- `authorId` → `author_id`

## 查询类型

### find 方法返回类型

```ts
// 返回实例或 null
const user: User | null = await User.findByPk(1);

// 返回实例数组
const users: User[] = await User.findAll();

// 返回第一个或 null
const first: User | null = await User.findOne({ where: { status: 1 } });

// 返回 count 和 rows
const result: { count: number; rows: User[] } = await User.findAndCountAll();
```

### include 关联查询

```ts
// 查询用户及其文章
const user = await User.findByPk(1, {
  include: [
    {
      model: Article,
      as: "articles",       // 必须与关联定义的 as 一致
      where: { status: 1 }, // 可选：过滤关联数据
      required: false,      // false = LEFT JOIN, true = INNER JOIN
    },
  ],
});

// 多级关联
const article = await Article.findByPk(1, {
  include: [
    {
      model: User,
      as: "author",
    },
    {
      model: Comment,
      as: "comments",
      include: [
        {
          model: User,
          as: "user",
        },
      ],
    },
  ],
});
```

## 模型工厂函数类型

项目使用工厂函数导出模型，签名统一为：

```ts
import { Sequelize, Model } from "sequelize";

// 工厂函数签名
export default function (sequelize: Sequelize): typeof Model {
  class User extends Model {
    // ...
  }
  User.init({ /* ... */ }, { sequelize, /* ... */ });
  return User;
}

// 更精确的类型
export default function (sequelize: Sequelize): ModelStatic<Model> {
  // ...
}
```

## 常见类型错误

### 错误 1：typeof Model 不能赋值给 ModelStatic

```ts
// ❌ 错误
static associate(models: Record<string, typeof Model>) {
  User.hasMany(models.Article, ...);  // 类型不兼容
}

// ✅ 正确
static associate(models: Record<string, ModelStatic<Model>>) {
  User.hasMany(models.Article as ModelStatic<Model>, ...);
}
```

### 错误 2：忘记 declare 属性

```ts
// ❌ 错误：属性不会被 Sequelize 识别
class User extends Model {
  id: number;        // TS 会要求初始化
}

// ✅ 正确
class User extends Model {
  declare id: number;  // Sequelize 负责注入
}
```

### 错误 3：模型实例 vs 模型类混淆

```ts
// User        → 模型类（ModelStatic）
// new User()  → 模型实例（Model）
// User.findAll() → 静态方法

const instance: User = await User.findByPk(1);  // 实例
const ModelClass: ModelStatic<User> = User;      // 类
```

## 类型导入速查

```ts
import {
  Sequelize,           // ORM 主类
  Model,               // 模型基类
  ModelStatic,         // 模型构造函数类型
  DataTypes,           // 数据类型
  Op,                  // 操作符（$eq, $like 等）
  Transaction,         // 事务类型
  WhereOptions,        // where 条件类型
  FindOptions,         // find 选项类型
  CreateOptions,       // create 选项类型
  UpdateOptions,       // update 选项类型
  DestroyOptions,      // destroy 选项类型
  Association,         // 关联类型
} from "sequelize";
```
