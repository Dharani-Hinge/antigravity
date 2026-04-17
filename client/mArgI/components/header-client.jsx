'use client'

import Link from 'next/link'
import { Button } from './ui/button'
import { UserIcon } from 'lucide-react'
import { MobileMenu } from './mobile-menu'
import { UserMenu } from './user-menu'
import { usePathname } from 'next/navigation'

const HeaderClient = ({ user }) => {
  const pathname = usePathname();
  const isAuthPage = pathname === '/sign-in' || pathname === '/sign-up';

  return (
    <header className='fixed top-0 w-full border-b bg-[#162032]/95 backdrop-blur-md z-50'>
      <nav className='container mx-auto px-4 h-16 md:h-20 flex items-center justify-between'>
        <Link href='/'>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img 
            src='/logo.png'
            alt='Gradvaly Logo' 
            width={180} 
            height={55}
            className='h-10 md:h-12 w-auto object-contain'
          />
        </Link>
        
        {/* Actions Area - Hidden on Auth Pages unless logged in? 
            User said: "when the user is in the sign up or sign in page in the header keep only the logo"
        */}
        {!isAuthPage && (
          <div className='flex items-center space-x-2 md:space-x-4'>
            {user ? (
              <>
                {/* Desktop Navigation removed as per user request */}
    
                {/* Mobile Navigation */}
                <div className='md:hidden'>
                  <MobileMenu />
                </div>
                <UserMenu user={user} />
              </>
            ) : (
              <div className='flex items-center space-x-2'>
                <Link href="/sign-in">
                  <Button variant="outline" size="sm" className="px-3 md:px-4">
                    <UserIcon className='h-4 w-4 mr-2'/>
                    <span>Sign In</span>
                  </Button>
                </Link>
                
                <Link href="/sign-up">
                  <Button size="sm" className="px-3 md:px-4">
                    <span>Sign Up</span>
                  </Button>
                </Link>
              </div>
            )}
          </div>
        )}
      </nav>
    </header>
  )
}

export default HeaderClient
