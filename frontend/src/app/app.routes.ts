import { Routes } from "@angular/router";
import { signedIn, signedOut } from "./auth/auth-guards";
import { SignInPage } from "./auth/sign-in-page";
import { TabsLayout } from "./tabs/tabs-layout";
import { TodayPage } from "./today/today-page";

// Two routes open the form: to add a habit, and to change one.
const habitFormPage = () => import("./habit-form/habit-form-page").then((m) => m.HabitFormPage);

// Today and the sign-in page are in the first download. The other pages are loaded
// apart (loadComponent), just after the app starts (PreloadAllModules, in app.config.ts):
// the app opens faster, and they are already there if the network goes.
export const routes: Routes = [
    { path: "sign-in", component: SignInPage, canActivate: [signedOut] },
    {
        // No page of its own: its guard protects every page below.
        path: "",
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
            { path: "habits/new", loadComponent: habitFormPage },
            // The :habitId parameter is given to the page's habitId input (withComponentInputBinding).
            { path: "habits/:habitId", loadComponent: habitFormPage },
        ],
    },
    { path: "**", redirectTo: "" },
];
