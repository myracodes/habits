import { Routes } from "@angular/router";
import { TodayPage } from "./today/today-page";

export const routes: Routes = [
    { path: "", component: TodayPage },
    { path: "**", redirectTo: "" },
];
