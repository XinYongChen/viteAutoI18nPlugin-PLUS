<template>
  <div class="lang-splitter">
    <h2>多语言文件拆分工具</h2>
    <div class="input-section">
      <label for="langFile">选择语言文件：</label>
      <input
          id="langFile"
          type="file"
          accept=".json"
          @change="onFileSelected"
          ref="fileInput"
      />
    </div>
    
    <!-- 新增：选择扫描目录或文件的功能 -->
    <div class="input-section">
      <label for="scanMethod">扫描方式：</label>
      <select v-model="scanMethod" @change="onScanMethodChange" class="scan-method-select">
        <option value="default">默认扫描</option>
        <option value="custom">选择文件或文件夹</option>
      </select>
    </div>
    
    <!-- 合并的文件或文件夹选择 -->
    <div v-if="scanMethod === 'custom'" class="input-section">
      <label for="customInput">选择文件或文件夹：</label>
      <input
          id="customInput"
          type="file"
          :webkitdirectory="selectType === 'folder'"
          :directory="selectType === 'folder'"
          accept=".vue,.js,.jsx,.ts,.tsx,.html,.json"
          @change="onCustomSelected"
          ref="customInput"
          class="folder-select"
          :multiple="false"
      />
      <div class="selection-type-toggle">
        <label>
          <input type="radio" v-model="selectType" value="file" @change="onSelectTypeChange" /> 选择文件
        </label>
        <label>
          <input type="radio" v-model="selectType" value="folder" @change="onSelectTypeChange" /> 选择文件夹
        </label>
      </div>
      <div v-if="selectedName" class="file-info">
        <span>{{ selectedName }}</span>
        <button class="reset-btn" @click="resetCustomSelection">重置</button>
      </div>
      <small style="display: block; margin-top: 5px; color: #666;">提示：请选择要扫描的文件或文件夹</small>
    </div>

    <div v-if="selectedFileName" class="file-info">
      已选择文件：{{ selectedFileName }}
    </div>

    <div class="output-section">
      <label>输出语言：</label>
      <div class="language-checkboxes">
        <label v-for="lang in availableLanguages" :key="lang">
          <input
              type="checkbox"
              v-model="selectedLanguages"
              :value="lang"
          />
          {{ getLangDisplayName(lang) }}
        </label>
      </div>
    </div>

    <div class="button-group">
      <button
          class="split-button"
          @click="splitFiles"
          :disabled="!selectedFileName || selectedLanguages.length === 0"
      >
        执行拆分（选择文件）
      </button>
      
      <button
          class="generate-button"
          @click="triggerI18nPlugin"
          :disabled="selectedLanguages.length === 0 || isProcessing"
      >
        {{ isProcessing ? '正在生成和拆分...' : '生成并拆分（自动）' }}
      </button>
    </div>

    <div v-if="message" class="message" :class="messageType">
      {{ message }}
    </div>

    <div v-if="splitResults" class="results">
      <h3>拆分结果：</h3>
      <ul>
        <li v-for="result in splitResults" :key="result.lang">
          {{ result.lang }}.json - {{ result.status }}
        </li>
      </ul>
    </div>
  </div>
</template>

<script setup>
import {ref} from 'vue';
import { SUPPORTED_LANGUAGES, LANGUAGE_DISPLAY_NAMES } from '../i18n-config.js';

const fileInput = ref(null);
const selectedFile = ref(null);
const selectedFileName = ref('');
const availableLanguages = SUPPORTED_LANGUAGES;
const selectedLanguages = ref([...SUPPORTED_LANGUAGES]);
const message = ref('');
const messageType = ref('');
const splitResults = ref([]);
const i18nMessage = ref('')
const isProcessing = ref(false)
// 新增：扫描方式相关变量
const scanMethod = ref('default'); // default, custom
const selectType = ref('file'); // file, folder
const customInput = ref(null);
const selectedItem = ref(null);
const selectedName = ref('');
const selectedItemType = ref(''); // file or folder
// 语言显示名称映射
const langDisplayNames = LANGUAGE_DISPLAY_NAMES;

// 扫描方式改变时的处理
const onScanMethodChange = () => {
  // 重置相关变量
  if (scanMethod.value === 'custom') {
    resetCustomSelection();
  }
};

// 处理选择类型（文件/文件夹）改变
const onSelectTypeChange = () => {
  resetCustomSelection();
};

// 处理自定义选择（文件或文件夹）
const onCustomSelected = (event) => {
  const items = event.target.files;
  if (items && items.length > 0) {
    const item = items[0];
    selectedItem.value = item;
    selectedName.value = item.name;
    
    // 判断是文件还是文件夹
    // 注意：在浏览器中，我们无法直接判断是否为文件夹，
    // 但可以通过webkitdirectory属性的设置状态来推断
    selectedItemType.value = selectType.value;
    
    const typeText = selectType.value === 'folder' ? '文件夹' : '文件';
    showMessage(`已选择${typeText}：${item.name}`, 'success');
  } else {
    showMessage(`请选择有效的${selectType.value === 'folder' ? '文件夹' : '文件'}`, 'error');
    resetCustomSelection();
  }
};

// 重置自定义选择
const resetCustomSelection = () => {
  selectedItem.value = null;
  selectedName.value = '';
  selectedItemType.value = '';
  if (customInput.value) {
    customInput.value.value = '';
  }
};

// 调用viteAutoI18nPlugin插件功能的函数
const triggerI18nPlugin = async () => {
  isProcessing.value = true
  i18nMessage.value = '正在调用viteAutoI18nPlugin插件功能...'

  try {
    // 准备请求体数据
    const requestBody = {};
    
    // 根据扫描方式设置请求参数
    if (scanMethod.value === 'custom' && selectedItem.value) {
      if (selectedItemType.value === 'folder') {
        // 注意：由于浏览器安全限制，我们无法获取完整的文件夹路径
        // 这里使用文件夹名称，实际应用中可能需要根据项目结构调整
        const folderName = selectedItem.value.name;
        requestBody.folderPath = folderName;
        i18nMessage.value = `正在扫描文件夹: ${folderName}...`;
      } else if (selectedItemType.value === 'file') {
        // 读取文件内容
        i18nMessage.value = `正在读取文件: ${selectedName.value}...`;
        const fileContent = await readFileAsText(selectedItem.value);
        requestBody.fileContent = fileContent;
        i18nMessage.value = `正在处理文件内容...`;
      }
    } else {
      i18nMessage.value = '使用默认扫描方式...';
    }

    const response = await fetch('/api/trigger-i18n', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(requestBody)
    })

    const data = await response.json()

    if (data.success) {
      i18nMessage.value = data.message
      
      // 如果有返回的indexJson数据，则直接进行拆分
      if (data.indexJson) {
        i18nMessage.value = '正在拆分生成的语言文件...'
        await splitFilesFromData(data.indexJson)
        i18nMessage.value = '语言文件生成并拆分完成！'
      }
      
      // 3秒后清除消息
      setTimeout(() => {
        i18nMessage.value = ''
      }, 3000)
    } else {
      i18nMessage.value = data.message || '调用失败'
    }
  } catch (error) {
    i18nMessage.value = '请求失败，请确保开发服务器正在运行'
    console.error('调用viteAutoI18nPlugin插件功能时出错:', error)
  } finally {
    isProcessing.value = false
  }
};

// 从API返回的indexJson数据直接拆分文件
const splitFilesFromData = async (indexJsonData) => {
  try {
    // 清空之前的结果
    splitResults.value = [];

    // 为每种语言创建数据对象
    const languageFiles = {};
    selectedLanguages.value.forEach(lang => {
      languageFiles[lang] = {};
    });

    // 按语言拆分数据
    Object.keys(indexJsonData).forEach(key => {
      selectedLanguages.value.forEach(lang => {
        if (indexJsonData[key] && indexJsonData[key][lang]) {
          languageFiles[lang][key] = indexJsonData[key][lang];
        }
      });
    });

    // 在浏览器中，提供下载链接
    const results = [];
    selectedLanguages.value.forEach(lang => {
      const content = JSON.stringify(languageFiles[lang], null, 2);
      const blob = new Blob([content], {type: 'application/json'});
      const url = URL.createObjectURL(blob);

      // 创建下载链接并模拟点击
      const a = document.createElement('a');
      a.href = url;
      a.download = `${lang}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      results.push({lang, status: '已下载'});
    });

    splitResults.value = results;
  } catch (error) {
    console.error('拆分文件时出错:', error);
    showMessage(`拆分文件时出错: ${error.message}`, 'error');
  }
};


// 获取语言显示名称
const getLangDisplayName = (langCode) => {
  return langDisplayNames[langCode] || langCode;
};

// 处理文件选择
const onFileSelected = (event) => {
  const file = event.target.files[0];
  if (file && file.type === 'application/json') {
    selectedFile.value = file;
    selectedFileName.value = file.name;
    showMessage('文件已选择', 'success');
  } else {
    showMessage('请选择有效的JSON文件', 'error');
    resetFileSelection();
  }
};

// 重置文件选择
const resetFileSelection = () => {
  selectedFile.value = null;
  selectedFileName.value = '';
  if (fileInput.value) {
    fileInput.value.value = '';
  }
};

// 显示消息
const showMessage = (msg, type = 'info') => {
  message.value = msg;
  messageType.value = type;
  setTimeout(() => {
    message.value = '';
    messageType.value = '';
  }, 3000);
};

// 执行拆分操作
const splitFiles = async () => {
  try {
    // 清空之前的结果
    splitResults.value = [];

    // 读取文件内容
    const fileContent = await readFileAsText(selectedFile.value);
    const langData = JSON.parse(fileContent);

    // 为每种语言创建数据对象
    const languageFiles = {};
    selectedLanguages.value.forEach(lang => {
      languageFiles[lang] = {};
    });

    // 按语言拆分数据
    Object.keys(langData).forEach(key => {
      selectedLanguages.value.forEach(lang => {
        if (langData[key] && langData[key][lang]) {
          languageFiles[lang][key] = langData[key][lang];
        }
      });
    });

    // 在浏览器中，我们不能直接写入文件系统
    // 所以我们模拟这个过程，并提供下载链接
    const results = [];
    selectedLanguages.value.forEach(lang => {
      const content = JSON.stringify(languageFiles[lang], null, 2);
      const blob = new Blob([content], {type: 'application/json'});
      const url = URL.createObjectURL(blob);

      // 创建下载链接并模拟点击
      const a = document.createElement('a');
      a.href = url;
      a.download = `${lang}.json`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);

      results.push({lang, status: '已下载'});
    });

    splitResults.value = results;
    showMessage('文件拆分完成，请查看下载的文件', 'success');

    // 重置选择
    resetFileSelection();
  } catch (error) {
    console.error('拆分文件时出错:', error);
    showMessage(`拆分文件时出错: ${error.message}`, 'error');
  }
};

// 读取文件内容为文本
const readFileAsText = (file) => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => resolve(e.target.result);
    reader.onerror = () => reject(new Error('文件读取失败'));
    reader.readAsText(file);
  });
};
</script>

<style scoped>
.lang-splitter {
  max-width: 600px;
  margin: 0 auto;
  padding: 20px;
  background: #f9f9f9;
  border-radius: 8px;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.1);
}

h2 {
  color: #333;
  margin-bottom: 20px;
  text-align: center;
}

.input-section {
    margin-bottom: 20px;
  }

  .input-section label {
    display: block;
    margin-bottom: 8px;
    font-weight: bold;
    color: #555;
  }

  .input-section input[type="file"] {
    width: 100%;
    padding: 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    background: white;
  }

  /* 扫描方式选择下拉框样式 */
  .scan-method-select {
    width: 100%;
    padding: 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    background-color: white;
    font-size: 14px;
    cursor: pointer;
  }

  .scan-method-select:hover {
    border-color: #999;
  }

  /* 文件夹选择输入框样式 */
  .folder-select {
    width: 100%;
    padding: 10px;
    border: 1px solid #ddd;
    border-radius: 4px;
    background-color: #f9f9f9;
    cursor: pointer;
  }

  .folder-select:hover {
    background-color: #f0f0f0;
  }

  /* 选择类型切换样式 */
  .selection-type-toggle {
    display: flex;
    gap: 20px;
    margin-top: 8px;
    margin-bottom: 8px;
  }
  
  .selection-type-toggle label {
    display: flex;
    align-items: center;
    font-size: 14px;
    cursor: pointer;
    color: #333;
  }
  
  .selection-type-toggle input[type="radio"] {
    margin-right: 5px;
    cursor: pointer;
  }
  
  /* 文件夹信息显示样式 */
  .file-info {
    margin-top: 8px;
    padding: 8px 12px;
    background-color: #f8f9fa;
    border: 1px solid #e9ecef;
    border-radius: 4px;
    display: flex;
    justify-content: space-between;
    align-items: center;
    font-size: 14px;
  }

  .file-info span {
    color: #495057;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 1;
  }

  .reset-btn {
    padding: 4px 12px;
    background-color: #6c757d;
    color: white;
    border: none;
    border-radius: 3px;
    cursor: pointer;
    font-size: 12px;
  }

  .reset-btn:hover {
    background-color: #5a6268;
  }

.file-info {
  padding: 10px;
  background: #e8f4f8;
  border-left: 4px solid #2196F3;
  margin-bottom: 20px;
  color: #0d47a1;
}

.output-section {
  margin-bottom: 20px;
}

.output-section label {
  display: block;
  margin-bottom: 8px;
  font-weight: bold;
  color: #555;
}

.language-checkboxes {
  display: flex;
  flex-wrap: wrap;
  gap: 15px;
}

.language-checkboxes label {
  display: flex;
  align-items: center;
  font-weight: normal;
  cursor: pointer;
}

.language-checkboxes input[type="checkbox"] {
  margin-right: 5px;
  cursor: pointer;
}

.button-group {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 20px;
}

.split-button,
.generate-button {
  width: 100%;
  padding: 12px;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  transition: background-color 0.3s;
}

.split-button {
  background: #4CAF50;
}

.split-button:hover:not(:disabled) {
  background: #45a049;
}

.generate-button {
  background: #2196F3;
}

.generate-button:hover:not(:disabled) {
  background: #1976D2;
}

.split-button:disabled,
.generate-button:disabled {
  background: #cccccc;
  cursor: not-allowed;
}

.message {
  margin-top: 20px;
  padding: 10px;
  border-radius: 4px;
  text-align: center;
}

.message.info {
  background: #e3f2fd;
  color: #1565c0;
}

.message.success {
  background: #e8f5e9;
  color: #2e7d32;
}

.message.error {
  background: #ffebee;
  color: #c62828;
}

.results {
  margin-top: 20px;
  padding: 15px;
  background: #f1f8e9;
  border-radius: 4px;
}

.results h3 {
  margin-top: 0;
  color: #558b2f;
}

.results ul {
  list-style: none;
  padding: 0;
}

.results li {
  padding: 5px 0;
  color: #33691e;
}
</style>
