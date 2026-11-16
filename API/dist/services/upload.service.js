import fs from "fs";
import path from "path";
import { uploadDao } from "../dao/upload.dao.js";
import { AppError } from "../middlewares/error.js";
export const uploadService = {
    getList: async (query = {}, page = 1, pageSize = 20) => {
        return uploadDao.findAll(query, page, pageSize);
    },
    getById: async (id) => {
        const upload = await uploadDao.findById(id);
        if (!upload) {
            throw new AppError(404, "UPLOAD_NOT_FOUND", "文件不存在");
        }
        return upload;
    },
    create: async (dto) => {
        return uploadDao.create(dto);
    },
    delete: async (id) => {
        const upload = await uploadDao.findById(id);
        if (!upload) {
            throw new AppError(404, "UPLOAD_NOT_FOUND", "文件不存在");
        }
        // 删除物理文件
        try {
            if (fs.existsSync(upload.filePath)) {
                fs.unlinkSync(upload.filePath);
            }
        }
        catch (err) {
            console.error("删除文件失败:", err);
        }
        await uploadDao.deleteById(id);
    },
    deleteBatch: async (ids) => {
        const uploads = await uploadDao.findAll({});
        const rows = uploads.rows || [];
        for (const id of ids) {
            const upload = rows.find((u) => u.id === id);
            if (upload) {
                try {
                    if (fs.existsSync(upload.filePath)) {
                        fs.unlinkSync(upload.filePath);
                    }
                }
                catch (err) {
                    console.error("删除文件失败:", err);
                }
            }
        }
        await uploadDao.deleteByIds(ids);
    },
    // 生成文件路径
    generatePath: (module = "article", ext) => {
        const date = new Date();
        const year = date.getFullYear();
        const month = String(date.getMonth() + 1).padStart(2, "0");
        const day = String(date.getDate()).padStart(2, "0");
        const uploadDir = path.join(process.cwd(), "uploads", module, String(year), month, day);
        if (!fs.existsSync(uploadDir)) {
            fs.mkdirSync(uploadDir, { recursive: true });
        }
        const fileName = `${Date.now()}-${Math.random().toString(36).substring(2, 10)}${ext}`;
        return {
            filePath: path.join(uploadDir, fileName),
            fileUrl: `/uploads/${module}/${year}/${month}/${day}/${fileName}`,
        };
    },
};
