import { Routes } from "@angular/router";
import { signedIn, signedOut } from "./auth/auth-guards";
import { HeaderLayout } from "./header/header-layout";
import { TabsLayout } from "./tabs/tabs-layout";
import { TodayPage } from "./today/today-page";

// Two routes open the form: to add a habit, and to change one.
const habitFormPage = () => import("./habit-form/habit-form-page").then((m) => m.HabitFormPage);
const categoryFormPage = () =>
    import("./categories/category-form-page").then((m) => m.CategoryFormPage);
const pauseFormPage = () => import("./pauses/pause-form-page").then((m) => m.PauseFormPage);

// Today, the page opened every day, is in the first download. The other pages are loaded
// apart (loadComponent), just after the app starts (PreloadAllModules, in app.config.ts):
// the app opens faster. Once installed, the service worker keeps them all on the phone.
export const routes: Routes = [
    {
        path: "sign-in",
        loadComponent: () => import("./auth/sign-in-page").then((m) => m.SignInPage),
        canActivate: [signedOut],
    },
    {
        // Its guard protects every page below, shown under the same header.
        path: "",
        component: HeaderLayout,
        canActivate: [signedIn],
        children: [
            {
                // The pages of the tab bar, shown with it.
                path: "",
                component: TabsLayout,
                children: [
                    { path: "", component: TodayPage },
                    {
                        path: "week",
                        loadComponent: () => import("./week/week-page").then((m) => m.WeekPage),
                    },
                    {
                        path: "month",
                        loadComponent: () => import("./month/month-page").then((m) => m.MonthPage),
                    },
                    {
                        path: "year",
                        loadComponent: () => import("./year/year-page").then((m) => m.YearPage),
                    },
                ],
            },
            {
                path: "badges",
                loadComponent: () => import("./badges/badges-page").then((m) => m.BadgesPage),
            },
            {
                path: "habits",
                loadComponent: () =>
                    import("./my-habits/my-habits-page").then((m) => m.MyHabitsPage),
            },
            { path: "habits/new", loadComponent: habitFormPage },
            // The :habitId parameter is given to the page's habitId input (withComponentInputBinding).
            { path: "habits/:habitId", loadComponent: habitFormPage },
            {
                // The settings list, and the pages it opens under its own address.
                path: "settings",
                children: [
                    {
                        path: "",
                        loadComponent: () =>
                            import("./settings/settings-page").then((m) => m.SettingsPage),
                    },
                    {
                        path: "account",
                        loadComponent: () =>
                            import("./account/account-page").then((m) => m.AccountPage),
                    },
                    {
                        path: "categories",
                        loadComponent: () =>
                            import("./categories/categories-page").then((m) => m.CategoriesPage),
                    },
                    { path: "categories/new", loadComponent: categoryFormPage },
                    { path: "categories/:categoryId", loadComponent: categoryFormPage },
                    {
                        path: "archives",
                        loadComponent: () =>
                            import("./archives/archives-page").then((m) => m.ArchivesPage),
                    },
                    {
                        path: "pauses",
                        loadComponent: () =>
                            import("./pauses/pauses-page").then((m) => m.PausesPage),
                    },
                    { path: "pauses/new", loadComponent: pauseFormPage },
                    { path: "pauses/:pauseId", loadComponent: pauseFormPage },
                    {
                        path: "about",
                        loadComponent: () =>
                            import("./settings/about-page").then((m) => m.AboutPage),
                    },
                ],
            },
        ],
    },
    { path: "**", redirectTo: "" },
];
