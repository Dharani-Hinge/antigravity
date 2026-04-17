"use client"

import React from 'react'
import Link from 'next/link'
import { Button } from './ui/button'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
  DropdownMenuSeparator,
} from './ui/dropdown-menu'
import { FileText, GraduationCap, LayoutDashboard, Menu, PenBox, Briefcase, Mail, Instagram, Headset, MessageCircle } from 'lucide-react'

export const MobileMenu = () => {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon">
          <Menu className='h-6 w-6' />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-48">

        <DropdownMenuItem asChild>
          <Link href='/interview' className='flex items-center gap-2 cursor-pointer'>
             <GraduationCap className='h-4 w-4 text-primary animate-pulse'/>
             <span>AI Interview Preparation</span>
          </Link>
        </DropdownMenuItem>
        <DropdownMenuItem asChild>
          <Link href='/resume' className='flex items-center gap-2 cursor-pointer'>
             <FileText className='h-4 w-4 text-primary animate-pulse'/>
             <span>ATS Resume Builder</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href='/ai-cover-letter' className='flex items-center gap-2 cursor-pointer'>
             <PenBox className='h-4 w-4 text-primary animate-pulse'/>
             <span>AI Cover Letter</span>
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href='/jobs' className='flex items-center gap-2 cursor-pointer'>
            <Briefcase className='h-4 w-4 text-primary animate-pulse'/>
            <span>Recommended Jobs</span>
          </Link>
        </DropdownMenuItem>

      </DropdownMenuContent>
    </DropdownMenu>
  )
}
