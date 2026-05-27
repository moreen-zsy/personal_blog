import jwt from "jsonwebtoken";
// 获取一个token
const token = jwt.sign(
  { id: 52134, username: "moreen", role: "管理员" },
  "moreen",
  {
    expiresIn: "7d",
  }
);
console.log(token);

//解码token， 获取用户信息
const decoded = jwt.verify(token, "moreen");

console.dir(decoded);
