import {
    Github,
    Linkedin,
    Instagram,
    Globe,
    Flame,
    GraduationCap,
    Shield,
    BookOpen,
    Cpu,
    Gamepad2,
    Code,
    Database,
    Brain,
    Palette,
    Music,
    Users,
    type LucideIcon,
} from "lucide-react";

export interface TeamSocial {
    icon: LucideIcon;
    url: string;
    label: string;
}

export interface TeamMember {
    name: string;
    roles: string[];
    image: string;
    socials: TeamSocial[];
    color: string;
    roleIcons: LucideIcon[];
}

export interface PlatformFeature {
    icon: LucideIcon;
    title: string;
    description: string;
    color: string;
}

export interface FirefighterSlide {
    image: string;
    title: string;
    description: string;
}

export const teamMembers: TeamMember[] = [
    {
        name: "John Kervin D. Evangelista",
        roles: ["Project Head", "DevOps", "AI/ML Engineer", "Developer"],
        image: "/evangelista_1x1.webp",
        socials: [
            { icon: Github, url: "https://github.com/Toneejake", label: "GitHub" },
            { icon: Globe, url: "https://toneejake.tech", label: "Portfolio" },
            { icon: Linkedin, url: "https://www.linkedin.com/in/jkevangelista/", label: "LinkedIn" },
        ],
        color: "from-red-500 to-orange-500",
        roleIcons: [Shield, Code, Brain, Cpu],
    },
    {
        name: "Aedran Gabriel R. Teaño",
        roles: ["Game Developer", "3D/2D Artist", "Sound Designer"],
        image: "/teano_1x1.webp",
        socials: [
            { icon: Github, url: "https://github.com/Izect", label: "GitHub" },
            { icon: Instagram, url: "https://www.instagram.com/aedraaann/", label: "Instagram" },
            { icon: Linkedin, url: "https://www.linkedin.com/in/aedran-gabriel-teano-76b38a257/", label: "LinkedIn" },
        ],
        color: "from-purple-500 to-pink-500",
        roleIcons: [Gamepad2, Palette, Music],
    },
    {
        name: "Keinji C. Velina",
        roles: ["Developer", "Data Scientist", "AI Engineer"],
        image: "/velina_1x1.webp",
        socials: [
            { icon: Github, url: "https://github.com/sitol2", label: "GitHub" },
            { icon: Linkedin, url: "https://www.linkedin.com/in/keinji-velina-423736326/", label: "LinkedIn" },
        ],
        color: "from-blue-500 to-cyan-500",
        roleIcons: [Code, Database, Brain],
    },
    {
        name: "Kean Gabriel E. Salvahan",
        roles: ["Developer", "UI Designer", "UX Designer"],
        image: "/salvahan_pr.webp",
        socials: [
            { icon: Github, url: "https://github.com/kenji0011", label: "GitHub" },
            { icon: Globe, url: "https://kenji-v2-beta-green.vercel.app/#about", label: "Portfolio" },
            { icon: Linkedin, url: "https://www.linkedin.com/in/salvahan-kean-gabriel-e-06760537b", label: "LinkedIn" },
        ],
        color: "from-emerald-500 to-teal-500",
        roleIcons: [Code, Palette, GraduationCap],
    },
    {
        name: "Prince Genel R. Umali",
        roles: ["AI Engineer", "Developer", "Data Scientist"],
        image: "/umali_pr.webp",
        socials: [
            { icon: Github, url: "https://github.com/UmaliPrinceGenel", label: "GitHub" },
            { icon: Linkedin, url: "https://www.linkedin.com/in/umali-prince-genel-r-66a60637b/", label: "LinkedIn" },
        ],
        color: "from-amber-500 to-yellow-500",
        roleIcons: [Brain, Code, Database],
    },
    {
        name: "Justin Angelo A. Luzande",
        roles: ["Developer", "UI Designer", "UX Designer"],
        image: "/luzande_pr.webp",
        socials: [],
        color: "from-rose-500 to-pink-500",
        roleIcons: [Code, Palette, GraduationCap],
    },
    {
        name: "Aeron Jhed V. Lachano",
        roles: ["Game Designer", "Game Developer", "Task Master"],
        image: "/lachano_pr.webp",
        socials: [],
        color: "from-indigo-500 to-blue-500",
        roleIcons: [Palette, Gamepad2, Shield],
    },
    {
        name: "Axcel Andrei V. Delos Reyes",
        roles: ["Game Designer", "Game Developer", "Task Master"],
        image: "/delosreyes_pr.webp",
        socials: [],
        color: "from-violet-500 to-purple-500",
        roleIcons: [Palette, Gamepad2, Shield],
    },
    {
        name: "Zyril G. Dela Paz",
        roles: ["Game Designer", "Game Developer", "The Right Call"],
        image: "/delapaz_pr.webp",
        socials: [],
        color: "from-orange-500 to-red-500",
        roleIcons: [Palette, Gamepad2, Shield],
    },
    {
        name: "Allain A. Kumar",
        roles: ["EDITH Simulation"],
        image: "/kumar_pr.webp",
        socials: [],
        color: "from-cyan-500 to-blue-500",
        roleIcons: [Cpu],
    },
    {
        name: "Aron Gabriel L. Ogayon",
        roles: ["AI", "Backend Developer", "EDITH Simulation"],
        image: "/ogayon_pr.webp",
        socials: [],
        color: "from-fuchsia-500 to-purple-500",
        roleIcons: [Brain, Code, Cpu],
    },
    {
        name: "Janvher Lucas J. Sarmiento",
        roles: ["UI Designer", "EDITH Simulation"],
        image: "/sarmiento_pr.webp",
        socials: [],
        color: "from-lime-500 to-green-500",
        roleIcons: [Palette, Cpu],
    },
    {
        name: "Francis Neil M. Mistica",
        roles: ["AI/ML Engineer", "Minecraft SMP"],
        image: "/mistica_pr.webp",
        socials: [
            { icon: Github, url: "https://github.com/Kiko915", label: "GitHub" },
            { icon: Globe, url: "https://francismistica.me", label: "Portfolio" },
            { icon: Linkedin, url: "https://www.linkedin.com/in/devkaiko/", label: "LinkedIn" },
        ],
        color: "from-orange-500 to-amber-500",
        roleIcons: [Brain, Gamepad2],
    },
    {
        name: "Ian Patrick Z. Mesias",
        roles: ["Research & Communications", "Minecraft SMP"],
        image: "/mesias_pr.webp",
        socials: [
            { icon: Github, url: "https://github.com/imPickleRiick", label: "GitHub" },
            { icon: Linkedin, url: "https://www.linkedin.com/in/ian-patrick-mesias-6a935421b/", label: "LinkedIn" },
        ],
        color: "from-pink-500 to-rose-500",
        roleIcons: [Users, Gamepad2],
    },
    {
        name: "Dheyn Michael Orlanda",
        roles: ["Software Engineer", "Minecraft SMP"],
        image: "/orlanda_pr.webp",
        socials: [
            { icon: Github, url: "https://github.com/Necookie", label: "GitHub" },
            { icon: Globe, url: "https://necookie.dev", label: "Portfolio" },
            { icon: Linkedin, url: "https://www.linkedin.com/in/dheyn-michael-orlanda-35b6b931b/", label: "LinkedIn" },
        ],
        color: "from-violet-500 to-indigo-500",
        roleIcons: [Code, Gamepad2],
    },
];

export const platformFeatures: PlatformFeature[] = [
    {
        icon: BookOpen,
        title: "E-Learning Modules",
        description: "Interactive courses tailored for kids, adults, and fire safety professionals.",
        color: "bg-blue-600 text-white",
    },
    {
        icon: Brain,
        title: "Berong AI Chatbot",
        description: "Ask Berong any question about fire prevention, emergency preparedness, and BFP guidelines.",
        color: "bg-purple-600 text-white",
    },
    {
        icon: Flame,
        title: "Fire Simulation",
        description: "Practice your home fire escape plan with a realistic 3D fire spread simulation (EDITH).",
        color: "bg-emerald-600 text-white",
    },
    {
        icon: Gamepad2,
        title: "Educational Games",
        description: "Play interactive mini-games like Task Master, Hazard Blitz, and more to test your fire safety knowledge.",
        color: "bg-orange-500 text-white",
    },
];

export const firefighterSlides: FirefighterSlide[] = [
    {
        image: "/firefighters_1.webp",
        title: "BFP Santa Cruz Station Personnel",
        description: "The dedicated firefighting force of Santa Cruz Fire Station, always prepared for emergency response.",
    },
    {
        image: "/firefighters_2.webp",
        title: "Community Fire Safety Drills",
        description: "Conducting practical fire prevention drills, hands-on extinguisher operations, and life-safety seminars.",
    },
    {
        image: "/firefighters_3.webp",
        title: "Emergency Rescue & Response Team",
        description: "Specially trained for rapid urban search, swift water rescue, and advanced emergency medical care.",
    },
    {
        image: "/firefighters_4.webp",
        title: "Youth & School Safety Outreach",
        description: "Instilling fire safety consciousness and prevention awareness in the next generation of youth.",
    },
];
