import { Routes } from "@angular/router";
import { HabitFormPage } from "./habit-form/habit-form-page";
import { TodayPage } from "./today/today-page";

export const routes: Routes = [
    { path: "", component: TodayPage },
    { path: "habits/new", component: HabitFormPage },
    // The :habitId parameter is given to the page's habitId input (withComponentInputBinding).
    { path: "habits/:habitId", component: HabitFormPage },
    { path: "**", redirectTo: "" },
];
