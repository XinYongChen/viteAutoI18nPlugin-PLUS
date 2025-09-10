// 手动触发多语言生成脚本
const fs = require('fs');
const path = require('path');
const { BaiduTranslator } = require('vite-auto-i18n-plugin');
const { SUPPORTED_LANGUAGES } = require('./src/i18n-config');

// 配置插件参数
const pluginOptions = {
  translator: new BaiduTranslator({
    appId: '20250425002342204',
    appKey: '_vdEPB6DgoQUHsZ0Leeg'
  }),
  deepScan: true,
  originLang: 'zh-cn',
  targetLangList: SUPPORTED_LANGUAGES.filter(lang => lang !== 'zh-cn')
};

// 解析命令行参数
const parseCommandLineArgs = () => {
  const args = process.argv.slice(2);
  const options = {};
  
  for (let i = 0; i < args.length; i++) {
    if (args[i] === '--folder' && i + 1 < args.length) {
      options.folderPath = args[i + 1];
      i++;
    } else if (args[i] === '--content' && i + 1 < args.length) {
      options.fileContent = args[i + 1];
      i++;
    } else if (args[i] === '--file' && i + 1 < args.length) {
      try {
        const filePath = path.resolve(args[i + 1]);
        if (fs.existsSync(filePath)) {
          options.fileContent = fs.readFileSync(filePath, 'utf-8');
          console.log(`已读取文件内容: ${filePath}`);
        } else {
          console.error(`文件不存在: ${filePath}`);
        }
      } catch (error) {
        console.error(`读取文件时出错:`, error);
      }
      i++;
    }
  }
  
  return options;
};

// 扫描项目文件获取中文文本
const scanFiles = (dir) => {
  let chineseTexts = {};
  console.log(`正在扫描目录: ${dir}`);

  try {
    const files = fs.readdirSync(dir);

    files.forEach(file => {
      const fullPath = path.join(dir, file);
      const stat = fs.statSync(fullPath);

      // 跳过node_modules和隐藏文件
      if (file === 'node_modules' || file.startsWith('.')) return;

      if (stat.isDirectory()) {
        // 递归扫描子目录
        Object.assign(chineseTexts, scanFiles(fullPath));
      } else {
        // 检查文件扩展名，包括html文件
        const ext = path.join('.', file).split('.').pop().toLowerCase();
        if (['.vue', '.js', '.jsx', '.ts', '.tsx', '.html'].includes('.' + ext)) {
          // 读取文件内容
          const content = fs.readFileSync(fullPath, 'utf-8');
          // 中文文本提取正则表达式
          const chineseMatches = content.match(/[\u4e00-\u9fa5]+/g) || [];
          console.log(`在文件 ${fullPath} 中找到 ${chineseMatches.length} 个中文文本片段`);

          chineseMatches.forEach(text => {
          if (text.trim().length > 1) { // 过滤掉单个汉字和空白文本
            const cleanText = text.trim();
            // 暂时使用中文处理后的形式作为键名
            // 后面会统一翻译为英文键名
            const tempKey = cleanText.replace(/\s+/g, '_').toLowerCase();
            chineseTexts[tempKey] = cleanText;
            console.log(`提取到中文文本: ${cleanText} (临时键名: ${tempKey})`);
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

// 主函数
const generateI18nFiles = async (options = {}) => {
  console.log('开始手动触发多语言生成...');
  
  const { folderPath, fileContent } = options;
  const projectRoot = __dirname;
  console.log(`项目根目录: ${projectRoot}`);
  console.log(`是否有提供文件夹路径: ${!!folderPath}`);
  console.log(`是否有提供文件内容: ${!!fileContent}`);

  // 先尝试直接扫描指定的文件夹或处理提供的文件内容
  let chineseTexts = {};
  
  // 1. 优先处理提供的文件内容
  if (fileContent) {
    console.log('开始处理提供的文件内容');
    // 从文件内容中提取中文文本
    const chineseMatches = fileContent.match(/[\u4e00-\u9fa5]+/g) || [];
    console.log(`从提供的文件内容中找到 ${chineseMatches.length} 个中文文本片段`);
    
    chineseMatches.forEach(text => {
      if (text.trim().length > 1) { // 过滤掉单个汉字和空白文本
        const cleanText = text.trim();
        const tempKey = cleanText.replace(/\s+/g, '_').toLowerCase();
        chineseTexts[tempKey] = cleanText;
        console.log(`从提供的文件内容提取到中文文本: ${cleanText} (临时键名: ${tempKey})`);
      }
    });
  }
  // 2. 如果没有提供文件内容，扫描指定的文件夹或默认的src目录
  else if (folderPath) {
    const absoluteFolderPath = path.resolve(projectRoot, folderPath);
    console.log(`正在扫描指定的文件夹: ${absoluteFolderPath}`);
    chineseTexts = scanFiles(absoluteFolderPath);
  } else {
    // 默认扫描src目录
    console.log('正在扫描默认的src目录');
    chineseTexts = scanFiles(path.join(projectRoot, 'src'));
    
    // 单独扫描index.html文件
    const indexHtmlPath = path.join(projectRoot, 'index.html');
    if (fs.existsSync(indexHtmlPath)) {
      console.log(`单独扫描index.html文件: ${indexHtmlPath}`);
      const htmlContent = fs.readFileSync(indexHtmlPath, 'utf-8');
      const htmlChineseMatches = htmlContent.match(/[\u4e00-\u9fa5]+/g) || [];
      console.log(`在index.html中找到 ${htmlChineseMatches.length} 个中文文本片段`);
      
      htmlChineseMatches.forEach(text => {
        if (text.trim().length > 1) {
          const cleanText = text.trim();
          const key = cleanText.replace(/\s+/g, '_').toLowerCase();
          chineseTexts[key] = cleanText;
          console.log(`从index.html提取到中文文本: ${cleanText} (键名: ${key})`);
        }
      });
    }
  }

  console.log(`总共提取到 ${Object.keys(chineseTexts).length} 条中文文本`);
  if (Object.keys(chineseTexts).length === 0) {
    console.log('没有找到中文文本，使用测试数据');
    chineseTexts = {
      'test_text': '测试文本'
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

  // 为每个目标语言创建数据，调用翻译API
  for (const lang of pluginOptions.targetLangList) {
    for (const tempKey of Object.keys(chineseTexts)) {
      try {
        const chineseText = chineseTexts[tempKey];
        const englishKey = chineseToEnglishKeyMap[tempKey];
         
        let translatedText;

        // 如果translator存在并且有translate方法，则调用它
        if (pluginOptions.translator && typeof pluginOptions.translator.translate === 'function') {
          console.log(`正在翻译文本 "${chineseText}" 到 ${lang}`);
          translatedText = await pluginOptions.translator.translate(chineseText, 'zh-cn', lang);
        } else {
          // 如果翻译API不可用，使用模拟翻译
          console.log(`翻译API不可用，使用模拟翻译文本 "${chineseText}" 到 ${lang}`);
          if (lang === 'en') {
            translatedText = `[Translated to English] ${chineseText}`;
          } else if (lang === 'ja') {
            translatedText = `[日本語訳] ${chineseText}`;
          } else if (lang === 'cht') {
            translatedText = chineseText; // 对于繁體中文，暂时使用简体中文
          } else if (lang === 'th') {
            translatedText = `[แปลเป็นไทย] ${chineseText}`;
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
  const langDir = path.join(projectRoot, 'lang');
  if (!fs.existsSync(langDir)) {
    fs.mkdirSync(langDir, { recursive: true });
  }

  // 写入index.json文件
  const indexFilePath = path.join(langDir, 'index.json');
  fs.writeFileSync(indexFilePath, JSON.stringify(multiLangData, null, 2), 'utf-8');
  console.log(`多语言文件已生成: ${indexFilePath}`);
  console.log(`生成的多语言数据包含 ${Object.keys(multiLangData).length} 条记录`);
};

// 执行生成
const commandLineOptions = parseCommandLineArgs();
generateI18nFiles(commandLineOptions).catch(error => {
  console.error('生成多语言文件时出错:', error);
  process.exit(1);
});