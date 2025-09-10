<script setup>
import LangSplitter from './components/LangSplitter.vue'
</script>

<template>
  <div class="app">
    <header>
      <img alt="Vue logo" class="logo" src="./assets/logo.svg" width="125" height="125"/>
      <h1>多语言文件拆分工具</h1>
    </header>

    <main>
      <LangSplitter/>
    </main>

    <footer>
      <p>使用说明：选择包含多语言数据的JSON文件，选择需要导出的语言，然后点击拆分按钮。</p>
    </footer>
  </div>
</template>

<style scoped>
.app {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  background-color: #f5f5f5;
  width: 100%;
  max-width: 1200px;
  margin: 0 auto;
}

header {
  background-color: #fff;
  padding: 2rem 0;
  text-align: center;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.logo {
  display: block;
  margin: 0 auto 1rem;
}

h1 {
  color: #333;
  font-size: 1.8rem;
  margin: 0;
}

main {
  flex: 1;
  padding: 2rem;
  display: flex;
  justify-content: center;
  align-items: center;
}

footer {
  background-color: #333;
  color: #fff;
  text-align: center;
  padding: 1rem;
  font-size: 0.9rem;
}

footer p {
  margin: 0;
}

@media (min-width: 1024px) {
  header {
    padding: 2rem;
  }

  main {
    padding: 3rem;
  }

  h1 {
    font-size: 2.2rem;
  }
}
</style>
