"use client";

import Logo from "@/assets/logo3.png";
import { Home, Settings, Users, Package, ShoppingCart, ClipboardList, LogOut, Expand, Minimize, HandCoins, MessageCircleCode } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupLabel, SidebarGroupContent, SidebarMenu, SidebarMenuItem, SidebarMenuButton, SidebarFooter } from "@/components/ui/sidebar";
import Link from "next/link";
import { useAppContext } from "@/context/context";
import { Menubar, MenubarContent, MenubarItem, MenubarMenu, MenubarShortcut, MenubarTrigger } from "@/components/ui/menubar";
import { useRouter, usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import { Button } from "../ui/button";

const items = [
    { title: "Dashboard", url: "/dashboard", icon: Home },
    { title: "Usuarios", url: "/usuarios", icon: Users },
    { title: "Produtos", url: "/produtos", icon: Package },
    { title: "Pedidos", url: "/pedidos", icon: ClipboardList },
    { title: "Vender", url: "/vendas", icon: ShoppingCart },
    { title: "Caixa", url: "/caixa", icon: HandCoins },
    { title: "WhatsApp", url: "/whatsapp", icon: MessageCircleCode },
    { title: "Configurações", url: "/configuracoes", icon: Settings },
];

const getIniciais = (nome: string) => {
    const nomes = nome.split(" ");
    return `${nomes[0][0]}${nomes[1][0]}`.toUpperCase();
};

export function AppSidebar() {
    const { user, setUser } = useAppContext();
    const router = useRouter();
    const pathname = usePathname();

    // Estado para fullscreen
    const [isFullscreen, setIsFullscreen] = useState(false);

    // Efeito para monitorar o estado do fullscreen
    useEffect(() => {
        const handleFullscreenChange = () => {
            setIsFullscreen(!!document.fullscreenElement);
        };

        document.addEventListener("fullscreenchange", handleFullscreenChange);
        return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
    }, []);

    // Função para alternar fullscreen
    const toggleFullscreen = () => {
        if (!document.fullscreenElement) {
            document.documentElement.requestFullscreen();
        } else {
            document.exitFullscreen();
        }
    };

    // Evite condicionais antes dos Hooks
    if (!user) {
        return <div>Carregando...</div>;
    }

    const iniciais = user && user.nome ? getIniciais(user.nome) : "?";

    const handleLogout = async () => {
        await fetch("/api/logout", { method: "POST" });
        setUser(null);
        router.push("/login");
    };

    return (
        <Sidebar>
            <SidebarContent>
                <SidebarGroup>
                    <SidebarGroupLabel className="text-2xl font-semibold text-violet-800 flex flex-col justify-center items-center py-20">
                        {/* ir para home */}
                        <Button variant="ghost" className="" onClick={() => router.push("/")}>

                            <img src={Logo.src} alt="Logo" width={170} />
                        </Button>
                        <div className="flex flex-row justify-between items-center w-full mt-2">
                            <span className="w-1/10"></span>
                            {/* <span className="w-8/10">Cascata Grill</span> */}
                            <div className="w-1/10">
                                {isFullscreen ? (
                                    <Minimize className="w-4 h-4 cursor-pointer hover:bg-slate-100" onClick={toggleFullscreen} />
                                ) : (
                                    <Expand className="w-4 h-4 cursor-pointer hover:bg-slate-100" onClick={toggleFullscreen} />
                                )}
                            </div>
                        </div>
                    </SidebarGroupLabel>
                    <SidebarGroupContent>
                        <SidebarMenu className="gap-5">
                            {items.map((item) => (
                                <SidebarMenuItem key={item.title}>
                                    <SidebarMenuButton asChild>
                                        <Link
                                            href={item.url}
                                            className={`flex items-center space-x-2 px-4 py-2 rounded-md ${pathname === item.url
                                                ? "bg-violet-200 text-violet-900"
                                                : "hover:bg-gray-100 text-gray-800"
                                                }`}
                                        >
                                            <item.icon />
                                            <span>{item.title}</span>
                                        </Link>
                                    </SidebarMenuButton>
                                </SidebarMenuItem>
                            ))}
                        </SidebarMenu>
                    </SidebarGroupContent>
                </SidebarGroup>
            </SidebarContent>
            <SidebarFooter>
                <div className="flex flex-row">
                    <div className="w-1/4">
                        <Avatar>
                            <AvatarImage src="" />
                            <AvatarFallback>{iniciais}</AvatarFallback>
                        </Avatar>
                    </div>
                    <div className="w-4/5">
                        <Menubar className="p-0 m-0">
                            <MenubarMenu>
                                <MenubarTrigger className="w-full m-0 bg-transparent">
                                    <div className="flex flex-col text-left">
                                        <p className="text-xs text-violet-700 font-semibold">{user.nome}</p>
                                        <p className="text-xs">{user.email}</p>
                                    </div>
                                </MenubarTrigger>
                                <MenubarContent>
                                    <MenubarItem onClick={handleLogout} className="cursor-pointer">
                                        Sair <MenubarShortcut><LogOut size={14} /></MenubarShortcut>
                                    </MenubarItem>
                                </MenubarContent>
                            </MenubarMenu>
                        </Menubar>
                    </div>
                </div>
                <div className="text-center text-sm text-gray-500">© 2024 NIC Technology</div>
            </SidebarFooter>
        </Sidebar>
    );
}
