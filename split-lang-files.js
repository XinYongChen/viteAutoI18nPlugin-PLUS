// 多语言文件拆分工具
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { SUPPORTED_LANGUAGES } from './src/i18n-config.js';

// 在ES模块中获取当前目录路径
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

/**
 * 将lang/index.json拆分为多个语言文件
 */
export function splitLanguageFiles() {
    try {
        // 获取index.json文件路径
        const indexJsonPath = path.resolve(__dirname, 'lang/index.json');

        // 检查文件是否存在
        if (!fs.existsSync(indexJsonPath)) {
            console.warn('未找到lang/index.json文件，跳过拆分操作');
            return;
        }

        // 读取JSON数据
        const langData = JSON.parse(fs.readFileSync(indexJsonPath, 'utf-8'));

        // 使用全局语言配置
        const languages = SUPPORTED_LANGUAGES;

        // 为每种语言创建数据对象
        const languageFiles = {};
        languages.forEach(lang => {
            languageFiles[lang] = {};
        });

        // 按语言拆分数据
        Object.keys(langData).forEach(key => {
            languages.forEach(lang => {
                if (langData[key] && langData[key][lang]) {
                    languageFiles[lang][key] = langData[key][lang];
                }
            });
        });

        // 创建lang目录（如果不存在）
        const langDir = path.resolve(__dirname, 'lang');
        if (!fs.existsSync(langDir)) {
            fs.mkdirSync(langDir);
        }

        // 写入各个语言文件
        languages.forEach(lang => {
            const outputPath = path.resolve(langDir, `${lang}.json`);
            fs.writeFileSync(outputPath, JSON.stringify(languageFiles[lang], null, 2), 'utf-8');
            console.log(`已生成 ${lang}.json 文件`);
        });

        console.log('多语言文件拆分完成！');
    } catch (error) {
        console.error('拆分多语言文件时出错:', error);
    }
}

// 如果直接运行此脚本，则执行拆分操作
// if (require.main === module) {
//   splitLanguageFiles();
// }

// 规范化路径比较，以解决Windows环境下的路径格式问题
const isDirectExecution = () => {
    try {
        // 将import.meta.url转换为文件路径
        const importMetaPath = import.meta.url.replace('file:///', '').replace(/\//g, path.sep);
        // 获取process.argv[1]的规范化路径
        const processArgvPath = path.resolve(process.argv[1]);
        // 比较两个规范化的路径
        return importMetaPath === processArgvPath;
    } catch (error) {
        return false;
    }
};

// 如果直接运行此脚本，则执行拆分操作
if (isDirectExecution()) {
    splitLanguageFiles();
}


// 导出函数，以便在其他地方使用
// module.exports = { splitLanguageFiles };
