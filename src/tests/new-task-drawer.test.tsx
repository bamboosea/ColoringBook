import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { HomePage } from "../components/home/HomePage";
import { NewTaskDrawer } from "../components/home/NewTaskDrawer";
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
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    if (input === "/api/provider-profiles") {
      return {
        ok: true,
        json: async () => providerProfiles
      } as Response;
    }

    if (input === "/api/tasks" && init?.method === "POST") {
      return {
        ok: true,
        json: async () => JSON.parse(String(init.body))
      } as Response;
    }

    if (input === "/api/tasks") {
      return {
        ok: true,
        json: async () => []
      } as Response;
    }

    throw new Error(`Unexpected fetch request: ${String(input)}`);
  });
});

afterEach(() => {
  vi.restoreAllMocks();
});

test("首页初始不显示新建任务抽屉字段", async () => {
  renderHomePage();
  await screen.findByText("最近任务");

  expect(screen.queryByLabelText("系统提示词")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("商品主题")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("目标平台")).not.toBeInTheDocument();
});

test("点击收起后关闭新建任务抽屉", async () => {
  const user = userEvent.setup();

  renderHomePage();
  await screen.findByText("最近任务");

  await user.click(screen.getByRole("button", { name: "打开任务启动盒" }));
  await user.click(screen.getByRole("button", { name: "收起" }));

  expect(screen.queryByLabelText("系统提示词")).not.toBeInTheDocument();
  expect(screen.queryByLabelText("商品主题")).not.toBeInTheDocument();
});

test("点击创建任务时走受控提交而不是浏览器默认提交", async () => {
  const user = userEvent.setup();
  const handleSubmit = vi.fn();

  render(
    <NewTaskDrawer
      open
      onClose={() => {}}
      onSubmit={handleSubmit}
      providerProfiles={providerProfiles}
    />
  );

  await user.type(screen.getByLabelText("系统提示词"), "儿童向粗线条海底场景");
  await user.type(screen.getByLabelText("商品主题"), "海底小丑鱼");
  await user.clear(screen.getByLabelText("页数"));
  await user.type(screen.getByLabelText("页数"), "24");
  await user.type(screen.getByLabelText("风格关键词"), "bold outline, playful composition");
  await user.selectOptions(screen.getByLabelText("生成流程"), "reference-to-line");
  await user.selectOptions(screen.getByLabelText("供应商档案"), "custom");
  await user.selectOptions(screen.getByLabelText("难度档位"), "hard");
  await user.click(screen.getByRole("button", { name: "创建任务" }));

  expect(handleSubmit).toHaveBeenCalledTimes(1);
  expect(handleSubmit).toHaveBeenCalledWith({
    prompt: "儿童向粗线条海底场景",
    theme: "海底小丑鱼",
    difficulty: "hard",
    pageCount: 24,
    platforms: ["etsy", "gumroad"],
    styleKeywords: ["bold outline", "playful composition"],
    generationMode: "reference-to-line",
    providerProfileId: "custom"
  });
  expect(screen.getByLabelText("系统提示词")).toBeInTheDocument();
});
