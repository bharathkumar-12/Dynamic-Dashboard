import { createRouter, createWebHistory } from 'vue-router'
import OverviewView from '../views/OverviewView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  scrollBehavior: (to, from, saved) => saved || (to.path === from.path ? false : { top: 0 }),
  routes: [
    { path: '/', name: 'overview', component: OverviewView, meta: { title: 'Overview' } },
    { path: '/kpi/:id', name: 'kpi', component: () => import('../views/KpiDetailView.vue'), meta: { title: 'KPI detail' } },
    { path: '/actions', name: 'actions', component: () => import('../views/ActionsView.vue'), meta: { title: 'Corrective actions' } },
    { path: '/settings', name: 'settings', component: () => import('../views/SettingsView.vue'), meta: { title: 'Settings' } },
    // Routes from the original template demo now point at their real successors.
    { path: '/task', redirect: '/actions' },
    { path: '/planner', redirect: '/' },
    { path: '/profile', redirect: '/settings' },
    { path: '/about', redirect: '/' },
    { path: '/:pathMatch(.*)*', name: 'not-found', component: () => import('../views/NotFoundView.vue'), meta: { title: 'Page not found' } },
  ],
})

router.afterEach((to) => {
  const t = to.meta.title
  document.title = t ? `${t} · Embryology KPI Dashboard` : 'Embryology KPI Dashboard'
})

export default router
