export async function readClipboard() {
  try {
    const items = await navigator.clipboard.read();

    for (const item of items) {
      // item.types 可能包含: "image/png", "text/plain", "text/html" 等
      console.log("支持的数据类型：", item.types);

      for (const type of item.types) {
        if (type === "image/png") {
          const blob = await item.getType(type);
          const img = document.createElement("img");
          img.src = URL.createObjectURL(blob);
          // 直接添加到页面中
          document.body.appendChild(img);
        } else if (type === "text/plain") {
          const blob = await item.getType(type);
          const text = await blob.text();
          console.log("文本内容：", text);
        } else if (type === "text/html") {
          const blob = await item.getType(type);
          const html = await blob.text();
          console.log("HTML 内容：", html);
        }
      }
    }
  } catch (err) {
    console.error("读取失败：", err);
  }
}
