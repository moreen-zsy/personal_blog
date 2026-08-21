//

const p = new Promise((resolve) => {
    setTimeout(() => {
        console.log("5秒到");
        resolve("这是newPromise的值");
    }, 5000);
});

p.then((res) => {
    console.log(res);
});

const o = Promise.resolve(333); // 状态锁定，始终是fullfilled

o.then((res) => {
    console.log(res); //获得了
});

console.log("同步代码截至");
