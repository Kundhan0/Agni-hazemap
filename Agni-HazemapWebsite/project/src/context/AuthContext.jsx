import { jsx as _jsx } from "react/jsx-runtime";
import { createContext, useContext, useEffect, useState } from 'react';
import { supabase } from '@/lib/supabase';
const AuthContext = createContext(undefined);

async function getFunctionErrorMessage(error) {
    if (typeof Response !== 'undefined' && error.context instanceof Response) {
        try {
            const body = await error.context.clone().json();
            if (typeof body?.error === 'string') {
                return body.error;
            }
        } catch {
            return error.message;
        }
    }
    return error.message;
}

export function AuthProvider({ children }) {
    const [session, setSession] = useState(null);
    const [company, setCompany] = useState(null);
    const [loading, setLoading] = useState(true);
    const loadCompany = async (userId) => {
        const { data } = await supabase
            .from('companies')
            .select('*')
            .eq('user_id', userId)
            .maybeSingle();
        setCompany(data ?? null);
    };
    useEffect(() => {
        let mounted = true;
        supabase.auth.getSession().then(({ data }) => {
            if (!mounted)
                return;
            setSession(data.session);
            if (data.session?.user) {
                loadCompany(data.session.user.id).finally(() => mounted && setLoading(false));
            }
            else {
                setLoading(false);
            }
        });
        const { data: listener } = supabase.auth.onAuthStateChange((_event, newSession) => {
            setSession(newSession);
            if (!newSession?.user) {
                setCompany(null);
                setLoading(false);
                return;
            }

            setLoading(true);
            window.setTimeout(() => {
                if (!mounted)
                    return;
                loadCompany(newSession.user.id).finally(() => mounted && setLoading(false));
            }, 0);
        });
        return () => {
            mounted = false;
            listener.subscription.unsubscribe();
        };
    }, []);
    const signUp = async (email, password) => {
        const { error } = await supabase.auth.signUp({ email, password });
        return { error: error?.message ?? null };
    };
    const signIn = async (identifier, password) => {
        const loginIdentifier = identifier.trim();
        if (!loginIdentifier.includes('@')) {
            const { data, error: functionError } = await supabase.functions.invoke('sign-in-with-username', {
                body: { username: loginIdentifier, password },
            });
            if (functionError) {
                return { error: await getFunctionErrorMessage(functionError) };
            }
            if (typeof data?.access_token !== 'string' || typeof data?.refresh_token !== 'string') {
                return { error: 'Could not sign in with that company username.' };
            }

            const { error } = await supabase.auth.setSession({
                access_token: data.access_token,
                refresh_token: data.refresh_token,
            });
            return { error: error?.message ?? null };
        }

        const { data, error } = await supabase.auth.signInWithPassword({
            email: loginIdentifier.toLowerCase(),
            password,
        });
        if (error) {
            return { error: error.message };
        }

        if (data.user?.app_metadata?.role !== 'data_operator') {
            const { data: companyDetails, error: companyError } = await supabase
                .from('companies')
                .select('email')
                .eq('user_id', data.user.id)
                .maybeSingle();
            if (companyError) {
                await supabase.auth.signOut({ scope: 'local' });
                return { error: 'Could not verify the company account. Please try again.' };
            }
            if (
                companyDetails?.email
                && companyDetails.email.trim().toLowerCase() !== data.user.email?.trim().toLowerCase()
            ) {
                await supabase.auth.signOut({ scope: 'local' });
                return { error: 'Company owners must sign in with the official company email or username.' };
            }
        }

        return { error: null };
    };
    const signOut = async () => {
        const { error } = await supabase.auth.signOut({ scope: 'local' });
        if (error && error.name !== 'AuthSessionMissingError' && error.message !== 'Auth session missing!') {
            return { error: error.message };
        }
        setSession(null);
        setCompany(null);
        return { error: null };
    };
    const refreshCompany = async () => {
        if (session?.user)
            await loadCompany(session.user.id);
    };
    return (_jsx(AuthContext.Provider, { value: {
            session,
            user: session?.user ?? null,
            company,
            loading,
            signUp,
            signIn,
            signOut,
            refreshCompany,
        }, children: children }));
}
export function useAuth() {
    const ctx = useContext(AuthContext);
    if (!ctx)
        throw new Error('useAuth must be used within AuthProvider');
    return ctx;
}
