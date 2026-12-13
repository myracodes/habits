import { Routes } from "@angular/router";
import { signedIn, signedOut } from "./auth/auth-guards";
import { SignInPage } from "./auth/sign-in-page";
import { BadgesPage } from "./badges/badges-page";
import { HabitFormPage } from "./habit-form/habit-form-page";
import { TodayPage } from "./today/today-page";

export const routes: Routes = [
    { path: "sign-in", component: SignInPage, canActivate: [signedOut] },
    {
        // No page of its own: its guard protects every page below.
        path: "",
        canActivate: [signedIn],
        children: [
            { path: "", component: TodayPage },
            { path: "badges", component: BadgesPage },
            { path: "habits/new", component: HabitFormPage },
            // The :habitId parameter is given to the page's habitId input (withComponentInputBinding).
            { path: "habits/:habitId", component: HabitFormPage },
        ],
    },
    { path: "**", redirectTo: "" },
];
