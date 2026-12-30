import { createApp } from 'vue';
import { createPinia } from 'pinia';
import App from '@/App.vue';
import { syncDocumentLocale } from '@/core/i18n';
import { logAppError } from '@/core/logger';
import '@/style.css';

syncDocumentLocale();

const app = createApp(App);

app.config.errorHandler = (err, _instance, info) => {
  logAppError('VueErrorHandler', err, info);
};

window.addEventListener('unhandledrejection', (event: PromiseRejectionEvent) => {
  logAppError('UnhandledRejection', event.reason);
});

app.use(createPinia());
app.mount('#app');
