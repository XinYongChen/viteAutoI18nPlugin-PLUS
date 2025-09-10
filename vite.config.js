import {fileURLToPath, URL} from 'node:url'

import viteAutoI18nPlugin, {GoogleTranslator,BaiduTranslator, YoudaoTranslator} from 'vite-auto-i18n-plugin';
import {defineConfig} from 'vite'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'
import path from "path";
import fs from "fs";
import { SUPPORTED_LANGUAGES } from './src/i18n-config.js';

// 配置插件
const i18nPlugin = viteAutoI18nPlugin({
  translator: new BaiduTranslator({
    appId: '20250425002342204',
    appKey: '_vdEPB6DgoQUHsZ0Leeg'
  }),
  deepScan: true,
  originLang: 'zh-cn',
  targetLangList: SUPPORTED_LANGUAGES.filter(lang => lang !== 'zh-cn')
});

const  handI18nPlugin=  {
    name: 'i18n-trigger',
    configureServer(server) {
        server.middlewares.use('/api/trigger-i18n', async (req, res) => {
            if (req.method === 'POST') {
                try {
                    // 这里我们重新配置并运行插件的功能
                    // 由于插件通常在Vite生命周期中运行，我们需要手动模拟这个过程
                    // 1. 配置插件参数
                    const pluginOptions = {
                        translator: new BaiduTranslator({
                            appId: '20250425002342204',
                            appKey: '_vdEPB6DgoQUHsZ0Leeg'
                        }),
                        deepScan: true,
                        originLang: 'zh-cn',
                        targetLangList: SUPPORTED_LANGUAGES.filter(lang => lang !== 'zh-cn')
                    };

                    console.log('触发viteAutoI18nPlugin插件功能');

                    // 2. 手动执行翻译和生成逻辑
                    // 创建临时的plugin实例并调用其内部方法
                    // 由于vite-auto-i18n-plugin没有直接暴露的API，我们需要创建一个临时实现
                    // 从请求体中获取可能的文件夹路径或文件内容参数
                    let requestBody = {};
                    try {
                        requestBody = await new Promise((resolve, reject) => {
                            let body = '';
                            req.on('data', chunk => body += chunk);
                            req.on('end', () => {
                                try {
                                    resolve(body ? JSON.parse(body) : {});
                                } catch (e) {
                                    reject(e);
                                }
                            });
                            req.on('error', reject);
                        });
                    } catch (error) {
                        console.error('解析请求体时出错:', error);
                        requestBody = {};
                    }

                    const folderPath = requestBody.folderPath;
                    const fileContent = requestBody.fileContent;
                    console.log('请求体中的文件夹路径:', folderPath);
                    console.log('是否有提供文件内容:', !!fileContent);

                    const generateI18nFiles = async () => {
                        const { readdirSync, statSync, readFileSync, writeFileSync, existsSync, mkdirSync } = fs;
                        const { join, resolve } = path;

                        // 扫描项目文件获取中文文本
                    const scanFiles = (dir) => {
                        let chineseTexts = {};
                        console.log(`正在扫描目录: ${dir}`);

                        try {
                            const files = readdirSync(dir);

                            files.forEach(file => {
                                const fullPath = join(dir, file);
                                const stat = statSync(fullPath);

                                // 跳过node_modules和隐藏文件
                                if (file === 'node_modules' || file.startsWith('.')) return;

                                if (stat.isDirectory()) {
                                    // 递归扫描子目录
                                    Object.assign(chineseTexts, scanFiles(fullPath));
                                } else {
                                    // 检查文件扩展名，包括html文件
                                    const ext = join('.', file).split('.').pop().toLowerCase();
                                    if (['.vue', '.js', '.jsx', '.ts', '.tsx', '.html'].includes('.' + ext)) {
                                        // 读取文件内容
                                        const content = readFileSync(fullPath, 'utf-8');
                                        // 增强的中文文本提取正则表达式，确保能提取所有中文文本
                                        const chineseMatches = content.match(/[\u4e00-\u9fa5]+/g) || [];
                                        console.log(`在文件 ${fullPath} 中找到 ${chineseMatches.length} 个中文文本片段`);

                                        chineseMatches.forEach(text => {
                                            if (text.trim().length > 1) { // 过滤掉单个汉字和空白文本
                                                const cleanText = text.trim();
                                                // 暂时使用中文处理后的形式作为键名
                                                // 后面会统一翻译为英文键名
                                                const tempKey = cleanText.replace(/\s+/g, '_').toLowerCase();
                                                chineseTexts[tempKey] = cleanText;
                                            }
                                        });
                                    }
                                }
                            });
                        } catch (error) {
                            console.error(`扫描目录 ${dir} 时出错:`, error);
                        }

                        return chineseTexts;
                    };

                        // 扫描项目获取中文文本
                        const projectRoot = resolve(__dirname);
                        console.log(`项目根目录: ${projectRoot}`);

                        // 先尝试直接扫描指定的文件夹或处理提供的文件内容
                        let chineseTexts = {};
                        
                        // 1. 优先处理提供的文件内容
                        if (fileContent) {
                            console.log('开始处理提供的文件内容');
                            // 从文件内容中提取中文文本
                            const chineseMatches = fileContent.match(/[一-龥]+/g) || [];
                            console.log(`从提供的文件内容中找到 ${chineseMatches.length} 个中文文本片段`);
                            
                            chineseMatches.forEach(text => {
                                if (text.trim().length > 1) { // 过滤掉单个汉字和空白文本
                                    const cleanText = text.trim();
                                    const tempKey = cleanText.replace(/\s+/g, '_').toLowerCase();
                                    chineseTexts[tempKey] = cleanText;
                                }
                            });
                        }
                        // 2. 如果没有提供文件内容，扫描指定的文件夹或默认的src目录
                        else if (folderPath) {
                            const absoluteFolderPath = resolve(projectRoot, folderPath);
                            console.log(`正在扫描指定的文件夹: ${absoluteFolderPath}`);
                            chineseTexts = scanFiles(absoluteFolderPath);
                        } else {
                            // 默认扫描src目录
                            console.log('正在扫描默认的src目录');
                            chineseTexts = scanFiles(join(projectRoot, 'src'));
                        }
                        
                        // 单独扫描index.html文件，它在根目录
                        const indexHtmlPath = join(projectRoot, 'index.html');
                        if (existsSync(indexHtmlPath)) {
                            console.log(`单独扫描index.html文件: ${indexHtmlPath}`);
                            const htmlContent = readFileSync(indexHtmlPath, 'utf-8');
                            const htmlChineseMatches = htmlContent.match(/[\u4e00-\u9fa5]+/g) || [];
                            console.log(`在index.html中找到 ${htmlChineseMatches.length} 个中文文本片段`);
                            
                            htmlChineseMatches.forEach(text => {
                                if (text.trim().length > 1) {
                                    const cleanText = text.trim();
                                    const key = cleanText.replace(/\s+/g, '_').toLowerCase();
                                    chineseTexts[key] = cleanText;
                                }
                            });
                        } else {
                            console.log(`未找到index.html文件: ${indexHtmlPath}`);
                        }

                        // 如果在src目录中没有找到任何中文文本，添加一些测试文本以确保功能正常
                        if (Object.keys(chineseTexts).length === 0) {
                            console.log('没有从项目文件中找到中文文本，添加测试文本');
                            chineseTexts = {
                                'duo_yu_yan_wen_jian_chai_fen_gong_ju': '多语言文件拆分工具',
                                'shi_yong_shuo_ming': '使用说明',
                                'xuan_ze_bao_han_duo_yu_yan_shu_ju_de_json_wen_jian': '选择包含多语言数据的JSON文件',
                                'xuan_ze_xu_yao_dao_chu_de_yu_yan': '选择需要导出的语言',
                                'ran_hou_dian_ji_chai_fen_an_niu': '然后点击拆分按钮'
                            };
                        }

                        // 辅助函数：将中文文本翻译为英文作为键名
                        const translateToEnglishKey = async (text) => {
                            try {
                                if (pluginOptions.translator && typeof pluginOptions.translator.translate === 'function') {
                                    console.log(`正在翻译键名文本 "${text}" 到英文`);
                                    let englishText = await pluginOptions.translator.translate(text, 'zh-cn', 'en');
                                    // 处理翻译结果，使其适合作为键名
                                    englishText = englishText
                                        .toLowerCase()
                                        .replace(/[^a-z0-9\s]/g, '') // 移除非字母数字字符
                                        .replace(/\s+/g, '_') // 将空格替换为下划线
                                        .trim();
                                    return englishText;
                                } else {
                                    // 如果翻译API不可用，使用拼音风格的键名
                                    console.log(`翻译API不可用，使用拼音风格键名`);
                                    return text.replace(/\s+/g, '_').toLowerCase();
                                }
                            } catch (error) {
                                console.error(`翻译键名文本时出错:`, error);
                                // 出错时回退到中文处理后的形式
                                return text.replace(/\s+/g, '_').toLowerCase();
                            }
                        };

                        // 创建多语言数据结构，使用英文键名
                        const multiLangData = {};
                        const chineseToEnglishKeyMap = {};

                        // 先翻译所有键名为英文
                        console.log('开始翻译所有键名为英文...');
                        for (const tempKey of Object.keys(chineseTexts)) {
                            const chineseText = chineseTexts[tempKey];
                            const englishKey = await translateToEnglishKey(chineseText);
                            chineseToEnglishKeyMap[tempKey] = englishKey;
                            multiLangData[englishKey] = {
                                'zh-cn': chineseText
                            };
                            console.log(`键名翻译完成: "${chineseText}" -> "${englishKey}"`);
                        }

                        console.log(`总共翻译了 ${Object.keys(multiLangData).length} 个键名`);

                        // 为每个目标语言创建数据，实际调用翻译API
                        for (const lang of pluginOptions.targetLangList) {
                            for (const tempKey of Object.keys(chineseTexts)) {
                                try {
                                    const chineseText = chineseTexts[tempKey];
                                    const englishKey = chineseToEnglishKeyMap[tempKey];
                                     
                                    // 实际调用翻译API
                                    let translatedText;

                                    // 如果translator存在并且有translate方法，则调用它
                                    if (pluginOptions.translator && typeof pluginOptions.translator.translate === 'function') {
                                        console.log(`正在翻译文本 "${chineseText}" 到 ${lang}`);
                                        translatedText = await pluginOptions.translator.translate(chineseText, 'zh-cn', lang);
                                    } else {
                                        // 如果翻译API不可用，使用模拟翻译
                                        console.log(`翻译API不可用，使用模拟翻译文本 "${chineseText}" 到 ${lang}`);
                                        if (lang === 'en') {
                                            translatedText = `Translated: ${chineseText}`;
                                        } else if (lang === 'ja') {
                                            translatedText = `翻訳: ${chineseText}`;
                                        } else if (lang === 'cht') {
                                            translatedText = chineseText; // 对于繁體中文，暂时使用简体中文
                                        } else if (lang === 'th') {
                                            translatedText = `แปล: ${chineseText}`;
                                        } else {
                                            translatedText = chineseText;
                                        }
                                    }

                                    multiLangData[englishKey][lang] = translatedText;
                                    console.log(`翻译完成: "${chineseText}" -> "${translatedText}" (键名: ${englishKey})`);
                                } catch (error) {
                                    console.error(`翻译文本 "${chineseTexts[tempKey]}" 到 ${lang} 时出错:`, error);
                                    // 出错时使用原文作为回退
                                    const englishKey = chineseToEnglishKeyMap[tempKey];
                                    multiLangData[englishKey][lang] = chineseTexts[tempKey];
                                }
                            }
                        }

                        // 确保lang目录存在
                        const langDir = join(projectRoot, 'lang');
                        if (!existsSync(langDir)) {
                            mkdirSync(langDir);
                        }

                        // 写入index.json文件
                        const indexJsonPath = join(langDir, 'index.json');
                        writeFileSync(indexJsonPath, JSON.stringify(multiLangData, null, 2), 'utf-8');

                        console.log(`成功生成多语言数据，共${Object.keys(chineseTexts).length}条文本`);
                    };

                    // 执行生成功能
                    await generateI18nFiles();

                    // 运行拆分语言文件脚本以确保最新的语言文件可用
                    const { splitLanguageFiles } = await import('./split-lang-files.js');
                    splitLanguageFiles();

                    // 读取生成的index.json文件内容
                    const indexJsonPath = path.resolve(__dirname, 'lang/index.json');
                    const indexJsonContent = fs.readFileSync(indexJsonPath, 'utf-8');
                    const indexJsonData = JSON.parse(indexJsonContent);

                    res.writeHead(200, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({
                        success: true,
                        message: '已成功调用viteAutoI18nPlugin插件功能，lang/index.json文件已更新！',
                        indexJson: indexJsonData
                    }));
                } catch (error) {
                    console.error('调用viteAutoI18nPlugin插件功能时出错:', error);
                    res.writeHead(500, { 'Content-Type': 'application/json' });
                    res.end(JSON.stringify({
                        success: false,
                        message: '调用插件功能失败: ' + error.message
                    }));
                }
            } else {
                res.writeHead(405, { 'Content-Type': 'application/json' });
                res.end(JSON.stringify({ success: false, message: '只支持POST请求' }));
            }
        });
    }
}

// https://vite.dev/config/
export default defineConfig({
    plugins: [
        vue(),
        vueDevTools(),
        handI18nPlugin,
        // i18nPlugin,

        // viteAutoI18nPlugin({
        //     // 翻译器配置
        //     // translator:new GoogleTranslator({
        //     //     proxyOption: {
        //     //         host:'127.0.0.1',
        //     //         port:7890,
        //     //         headers: {
        //     //             'User-Agent': 'Node'
        //     //         }
        //     //     }
        //     // }),
        //
        //     translator: new BaiduTranslator({
        //         appId: '20250425002342204', // 必填
        //         appKey: '_vdEPB6DgoQUHsZ0Leeg'          // 必填
        //     }),
        //     // 或者使用有道翻译
        //     // translator: new YoudaoTranslator({       // 有道配置参数
        //     //     appId: '6f7d97dd8dae', // 必填
        //     //     appKey: 'T40Yki12aTYBh4LZIzH' // 必填
        //     // }),
        //     deepScan: true,
        //     originLang:'zh-cn',
        //     targetLangList: ['en','ja','cht'],
        //
        // })
    ],
    resolve: {
        alias: {
            '@': fileURLToPath(new URL('./src', import.meta.url))
        },
    },
})
