import { createBrowserRouter, type RouteObject } from "react-router-dom";
import { HomePage } from "../components/home/HomePage";
import { TaskDetailPage } from "../components/task/TaskDetailPage";

export const routes: RouteObject[] = [
  { path: "/", element: <HomePage /> },
  { path: "/tasks/:taskId", element: <TaskDetailPage /> }
];

export const router = createBrowserRouter(routes);
