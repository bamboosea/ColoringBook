import type { Task } from "../types/task";

export const mockTasks: Task[] = [
  {
    id: "task-1",
    name: "小兔子春日花园涂色包",
    theme: "春天兔子花园",
    prompt:
      "围绕春天花园里的兔子下午茶、花拱门、胡萝卜小屋与彩蛋装饰，生成适合儿童上色的黑白线稿。",
    audience: "children",
    difficulty: "easy",
    pageCount: 12,
    platforms: ["etsy", "gumroad"],
    style: {
      keywords: ["bold outline", "spring garden"],
      referenceImages: []
    },
    generation: {
      mode: "reference-to-line",
      providerProfileId: "default",
      status: "completed"
    },
    status: "review",
    updatedAt: "2026-05-15T12:00:00.000Z",
    pages: [
      {
        id: "task-1-page-1",
        title: "兔子花门欢迎页",
        thumbnail: "/preview/task-1-page-1.png",
        status: "kept",
        generationPath: "direct-line"
      },
      {
        id: "task-1-page-2",
        title: "胡萝卜小屋",
        thumbnail: "/preview/task-1-page-2.png",
        status: "kept",
        generationPath: "direct-line"
      },
      {
        id: "task-1-page-3",
        title: "花园下午茶",
        thumbnail: "/preview/task-1-page-3.png",
        status: "kept",
        generationPath: "reference-to-line"
      },
      {
        id: "task-1-page-4",
        title: "郁金香迷宫",
        thumbnail: "/preview/task-1-page-4.png",
        status: "kept",
        generationPath: "direct-line"
      },
      {
        id: "task-1-page-5",
        title: "彩蛋推车",
        thumbnail: "/preview/task-1-page-5.png",
        status: "kept",
        generationPath: "reference-to-line"
      },
      {
        id: "task-1-page-6",
        title: "蘑菇音乐会",
        thumbnail: "/preview/task-1-page-6.png",
        status: "kept",
        generationPath: "direct-line"
      },
      {
        id: "task-1-page-7",
        title: "兔子与风筝",
        thumbnail: "/preview/task-1-page-7.png",
        status: "kept",
        generationPath: "direct-line"
      },
      {
        id: "task-1-page-8",
        title: "花冠派对",
        thumbnail: "/preview/task-1-page-8.png",
        status: "kept",
        generationPath: "reference-to-line"
      },
      {
        id: "task-1-page-9",
        title: "蝴蝶拱门",
        thumbnail: "/preview/task-1-page-9.png",
        status: "review",
        generationPath: "reference-to-line"
      },
      {
        id: "task-1-page-10",
        title: "花园秋千",
        thumbnail: "/preview/task-1-page-10.png",
        status: "rerun",
        generationPath: "direct-line"
      }
    ],
    copy: {
      title: "春天兔子花园儿童涂色页套装",
      highlights: [
        "12 页春日兔子主题线稿",
        "适合 4-8 岁儿童上色",
        "可直接用于 Etsy 和 Gumroad 上架"
      ],
      description:
        "一组围绕兔子花园和复活节氛围设计的儿童涂色页，适合打印成册或作为数字下载商品。",
      tags: ["spring coloring pages", "bunny garden", "kids printable"],
      etsyNotes: "首图建议放 3 张拼贴预览并强调数字下载。",
      gumroadNotes: "详情页突出可打印 PDF 与线稿干净度。"
    },
    exportBundle: {
      imagePackReady: true,
      pdfReady: false,
      zipReady: false,
      previewCount: 8
    }
  },
  {
    id: "task-2",
    name: "森林蘑菇静心涂色包",
    theme: "森林蘑菇静心",
    prompt:
      "为成人用户生成细节更丰富的森林蘑菇、蕨类与月夜小屋线稿，用于数字下载涂色册。",
    audience: "adult",
    difficulty: "medium",
    pageCount: 20,
    platforms: ["etsy"],
    style: {
      keywords: ["forest detail", "calm composition"],
      referenceImages: []
    },
    generation: {
      mode: "direct-line",
      providerProfileId: "default",
      status: "running"
    },
    status: "generating",
    updatedAt: "2026-05-14T08:30:00.000Z",
    pages: [
      {
        id: "task-2-page-1",
        title: "月夜蘑菇屋",
        thumbnail: "/preview/task-2-page-1.png",
        status: "kept",
        generationPath: "reference-to-line"
      },
      {
        id: "task-2-page-2",
        title: "蕨叶隧道",
        thumbnail: "/preview/task-2-page-2.png",
        status: "review",
        generationPath: "direct-line"
      }
    ],
    copy: {
      title: "森林蘑菇静心成人涂色页",
      highlights: [
        "偏细节向的成人涂色体验",
        "适合单页打印或装订成册",
        "用于数字商品首发测试"
      ],
      description: "面向成人用户的森林系线稿套装，强调植物纹理、层次和夜色氛围。",
      tags: ["adult coloring", "forest mushroom", "printable art"],
      etsyNotes: "可测试偏沉静风格封面。",
      gumroadNotes: ""
    },
    exportBundle: {
      imagePackReady: false,
      pdfReady: false,
      zipReady: false,
      previewCount: 1
    }
  }
];
