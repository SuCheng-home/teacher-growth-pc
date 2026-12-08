import Vue from 'vue';
import Vuex from 'vuex';
import archives from './modules/archives';
import app from './modules/app';


Vue.use(Vuex);

export default new Vuex.Store({
  modules: { archives, app },
  getters: {
    teacherIndexList: state => state.archives.teacherIndexList,
    teacherIndexFieldList: state => state.archives.teacherIndexFieldList,
    sidebarCollapsed: state => state.app.sidebarCollapsed
  }
});
