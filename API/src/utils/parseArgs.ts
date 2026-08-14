/**
 * 函数处理，采用process.argv获取进程参数，
 *  1. 获取pure参数数组，排除前两个无关参数,start<=  < end, 复数表示倒数。
 *  2. 将--选项： 参数。 转换为对象 | map.
 *  3. 判断根据环境参数启动不同环境参数注入。
 */
function parseArgs(argv: string[]) {
    const options: Record<string, string | boolean> = {};
    const positionals = []; // 非选项的位置参数

    for (let index = 0; index < argv.length; index++) {
        const arg = argv[index];

        // 支持 --key=value 形式
        if (arg.startsWith("--")) {
            // 是否包含切片， 如果没有返回-1。 如果有返回第一个字符出现的位置。
            const eqIndex = arg.indexOf("=");
            if (eqIndex !== -1) {
                const key = arg.slice(2, eqIndex);
                const value = arg.slice(eqIndex + 1);
                options[key] = value;
            } else {
                const key = arg.slice(2);
                // 取值：下一个参数存在且不是 -- 开头，则作为其值
                const next = argv[index + 1];
                if (next !== undefined && !next.startsWith("-")) {
                    options[key] = next;
                    index++; // 跳过已消费的值
                } else {
                    // 布尔开关
                    options[key] = true;
                }
            }
        } else if (arg.startsWith("-") && arg.length > 1) {
            // 支持 -k value 的短选项
            const key = arg.slice(1);
            const next = argv[index + 1];
            if (next !== undefined && !next.startsWith("-")) {
                options[key] = next;
                index++;
            } else {
                options[key] = true;
            }
        } else {
            positionals.push(arg);
        }
    }
    return { options, positionals };
}

export { parseArgs };
