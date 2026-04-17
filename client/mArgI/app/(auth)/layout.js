import React from 'react';
import BeamsBackground from '@/components/beams-background-wrapper';

const AuthLayout = ({ children }) => {
    return (
        <div className="flex flex-1 justify-center flex-col items-center pt-24 pb-12">
            <BeamsBackground className="fixed inset-0 z-0 pointer-events-none" />
            <div className="relative z-10 w-full flex justify-center px-4">
                {children}
            </div>
        </div>
    );
};
export default AuthLayout;