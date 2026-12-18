import React from 'react';
import { Link } from 'react-router-dom';
import { HeaderBar } from '../components/HeaderBar';

export const StaticPage = ({ title, content, theme, onToggleTheme, soundEnabled, onToggleSound }) => {
    const renderContent = (text) => {
        return text.split('\n').map((line, index) => {
            const trimmed = line.trim();
            if (!trimmed) return <div key={index} className="h-3" />;

            if (trimmed.startsWith('### ')) {
                return (
                    <h3
                        key={index}
                        className="text-lg font-extrabold mt-6 mb-2.5 tracking-tight"
                        style={{ color: 'var(--ink)' }}
                    >
                        {trimmed.replace('### ', '')}
                    </h3>
                );
            }

            if (trimmed.startsWith('- ')) {
                const bulletText = trimmed.replace('- ', '');
                const parts = bulletText.split(/(\*\*.*?\*\*)/g);
                return (
                    <li
                        key={index}
                        className="ml-5 list-disc leading-relaxed pl-1 mb-1.5 text-sm"
                        style={{ color: 'var(--soft)' }}
                    >
                        {parts.map((part, i) => {
                            if (part.startsWith('**') && part.endsWith('**')) {
                                return (
                                    <strong key={i} className="font-bold" style={{ color: 'var(--ink)' }}>
                                        {part.slice(2, -2)}
                                    </strong>
                                );
                            }
                            return part;
                        })}
                    </li>
                );
            }

            const parts = trimmed.split(/(\*\*.*?\*\*)/g);
            return (
                <p key={index} className="leading-relaxed mb-3 text-sm" style={{ color: 'var(--soft)' }}>
                    {parts.map((part, i) => {
                        if (part.startsWith('**') && part.endsWith('**')) {
                            return (
                                <strong key={i} className="font-bold" style={{ color: 'var(--ink)' }}>
                                    {part.slice(2, -2)}
                                </strong>
                            );
                        }
                        return part;
                    })}
                </p>
            );
        });
    };

    return (
        <div className="min-h-screen flex flex-col">
            <HeaderBar theme={theme} onToggleTheme={onToggleTheme} soundEnabled={soundEnabled} onToggleSound={onToggleSound} />

            <main className="w-[min(760px,100%-28px)] mx-auto py-8 flex-1">
                <Link to="/" className="arc-btn mb-6 text-xs">
                    <span>← back to lobby</span>
                </Link>

                <article
                    className="p-6 sm:p-8 rounded-[18px]"
                    style={{
                        backgroundColor: 'var(--panel)',
                        border: 'var(--b) solid var(--acc-line)',
                        boxShadow: '0 4px 0 0 var(--sh)',
                    }}
                >
                    <div className="f-px mb-2" style={{ color: 'var(--acc)' }}>
                        AJNABI DOCS
                    </div>
                    <h1
                        className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-6 m-0"
                        style={{ color: 'var(--ink)' }}
                    >
                        {title}
                    </h1>

                    <div>{renderContent(content)}</div>
                </article>
            </main>
        </div>
    );
};

export default StaticPage;
