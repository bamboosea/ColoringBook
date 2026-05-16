import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { HomePage } from "../components/home/HomePage";
import { loadTasks } from "../lib/storage";
import { TaskDetailPage } from "../components/task/TaskDetailPage";
import type { ProviderProfile } from "../types/task";

const providerProfiles: ProviderProfile[] = [
  {
    id: "default",
    label: "默认档案",
    providerType: "default",
    model: "gpt-image-1",
    baseUrl: "https://api.openai.com/v1",
    apiKey: ""
  },
  {
    id: "custom",
    label: "自定义档案",
    providerType: "custom",
    model: "custom-model",
    baseUrl: "https://example.com/v1",
    apiKey: "secret"
  }
];

function renderHomePage() {
  return render(
    <MemoryRouter>
      <HomePage />
    </MemoryRouter>
  );
}

beforeEach(() => {
  window.localStorage.clear();
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    if (input === "/api/provider-profiles" && (!init || init.method === undefined)) {
      return {
        ok: true,
        json: async () => providerProfiles
      } as Response;
    }

    if (input === "/api/provider-profiles/custom" && init?.method === "PUT") {
      return {
        ok: true,
        json: async () => JSON.parse(String(init.body))
      } as Response;
    }

    if (input === "/api/tasks" && (!init || init.method === undefined)) {
      return {
        ok: true,
        json: async () => []
      } as Response;
    }

    if (input === "/api/tasks" && init?.method === "POST") {
      return {
        ok: true,
        json: async () => JSON.parse(String(init.body))
      } as Response;
    }

    throw new Error(`Unexpected fetch request: ${String(input)}`);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("首页展示标题与引导文案", async () => {
  renderHomePage();
  await screen.findByText("最近任务");

  expect(screen.getByText("今天来做新的涂色商品包")).toBeInTheDocument();
  expect(
    screen.getByText("像在工作台上整理一套准备上架的商品，把主题、平台、页数和风格一次排好。")
  ).toBeInTheDocument();
  expect(screen.getByText("最近任务")).toBeInTheDocument();
});

test("点击入口后展开完整的新建任务表单", async () => {
  const user = userEvent.setup();

  renderHomePage();

  await user.click(screen.getByRole("button", { name: "打开任务启动盒" }));

  expect(screen.getByLabelText("系统提示词")).toBeInTheDocument();
  expect(screen.getByLabelText("商品主题")).toBeInTheDocument();
  expect(screen.getByLabelText("目标平台")).toBeInTheDocument();
  expect(screen.getByLabelText("页数")).toBeInTheDocument();
  expect(screen.getByLabelText("风格关键词")).toBeInTheDocument();
  expect(screen.getByLabelText("生成流程")).toBeInTheDocument();
  expect(screen.getByLabelText("供应商档案")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "创建任务" })).toBeInTheDocument();
});

test("通过真实路由入口挂载首页", async () => {
  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route path="/" element={<HomePage />} />
      </Routes>
    </MemoryRouter>
  );
  await screen.findByText("最近任务");

  expect(screen.getByText("今天来做新的涂色商品包")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "打开任务启动盒" })).toBeInTheDocument();
});

test("提交新任务后跳转到详情页并保留完整配置", async () => {
  const user = userEvent.setup();
  function CurrentPath() {
    const location = useLocation();

    return <span data-testid="current-path">{location.pathname}</span>;
  }

  render(
    <MemoryRouter initialEntries={["/"]}>
      <Routes>
        <Route
          path="*"
          element={
            <>
              <CurrentPath />
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/tasks/:taskId" element={<TaskDetailPage />} />
              </Routes>
            </>
          }
        />
      </Routes>
    </MemoryRouter>
  );

  await user.click(screen.getByRole("button", { name: "打开任务启动盒" }));
  await user.type(screen.getByLabelText("系统提示词"), "海底气泡与珊瑚元素");
  await user.type(screen.getByLabelText("商品主题"), "海底小丑鱼");
  await user.clear(screen.getByLabelText("页数"));
  await user.type(screen.getByLabelText("页数"), "24");
  await user.type(screen.getByLabelText("风格关键词"), "bold outline, undersea scene");
  await user.selectOptions(screen.getByLabelText("生成流程"), "reference-to-line");
  await user.selectOptions(screen.getByLabelText("供应商档案"), "custom");
  await user.selectOptions(screen.getByLabelText("难度档位"), "hard");
  await user.click(screen.getByRole("button", { name: "创建任务" }));

  await waitFor(() => {
    expect(screen.getByTestId("current-path")).toHaveTextContent(/^\/tasks\/task-/);
  });
  expect(await screen.findByRole("heading", { level: 1, name: "海底小丑鱼涂色商品包" })).toBeInTheDocument();

  const savedTask = loadTasks()[0];
  expect(savedTask.prompt).toBe("海底气泡与珊瑚元素");
  expect(savedTask.pageCount).toBe(24);
  expect(savedTask.platforms).toEqual(["etsy", "gumroad"]);
  expect(savedTask.style.keywords).toEqual(["bold outline", "undersea scene"]);
  expect(savedTask.generation.mode).toBe("reference-to-line");
  expect(savedTask.generation.providerProfileId).toBe("custom");
  expect(savedTask.difficulty).toBe("hard");
});

test("首页可以保存自定义供应商档案", async () => {
  const user = userEvent.setup();

  renderHomePage();

  await user.click(screen.getByRole("button", { name: "打开供应商设置" }));
  await user.click(screen.getByRole("tab", { name: "自定义档案" }));
  await user.clear(screen.getByLabelText("模型名称"));
  await user.type(screen.getByLabelText("模型名称"), "my-custom-model");
  await user.clear(screen.getByLabelText("接口地址"));
  await user.type(screen.getByLabelText("接口地址"), "https://custom.example.com/v1");
  await user.clear(screen.getByLabelText("API Key"));
  await user.type(screen.getByLabelText("API Key"), "custom-secret");
  await user.click(screen.getByRole("button", { name: "保存当前档案" }));

  expect(globalThis.fetch).toHaveBeenCalledWith(
    "/api/provider-profiles/custom",
    expect.objectContaining({
      method: "PUT",
      headers: {
        "Content-Type": "application/json"
      }
    })
  );
});

test("供应商设置会拦截非法接口地址", async () => {
  const user = userEvent.setup();

  renderHomePage();

  await user.click(screen.getByRole("button", { name: "打开供应商设置" }));
  await user.click(screen.getByRole("tab", { name: "自定义档案" }));
  await user.clear(screen.getByLabelText("接口地址"));
  await user.type(screen.getByLabelText("接口地址"), "not-a-url");
  await user.click(screen.getByRole("button", { name: "保存当前档案" }));

  expect(screen.getByText("接口地址格式不正确。")).toBeInTheDocument();
  expect(globalThis.fetch).not.toHaveBeenCalledWith(
    "/api/provider-profiles/custom",
    expect.objectContaining({
      method: "PUT"
    })
  );
});

test("最近任务卡片提供进入详情页的链接", async () => {
  renderHomePage();
  await screen.findByText("最近任务");

  expect(screen.getByRole("link", { name: "查看任务 小兔子春日花园涂色包" })).toHaveAttribute(
    "href",
    "/tasks/task-1"
  );
});
