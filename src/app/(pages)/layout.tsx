"use client"
import React from 'react';
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar"
import { AppSidebar } from "@/components/parts/app-sidebar"
import LoadingScreen from '@/components/loading';


export default function RootLayout({
    children,
}: {
    children: React.ReactNode
}) {

    // const [isCheckingLogin, setIsCheckingLogin] = useState(false);


    return (
        <>
            {/* {!isCheckingLogin ? (
                <LoadingScreen />) : ( */}
            <SidebarProvider>
                <AppSidebar />
                <main className='w-screen'>
                    <SidebarTrigger />
                    {children}
                </main>
            </SidebarProvider>
            {/* )} */}
        </>
    )
}
