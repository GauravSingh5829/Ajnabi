import React, { useState, useRef, useEffect } from 'react';
import { Reply, SmilePlus, X } from 'lucide-react';

const REACTION_EMOJIS = ['❤️', '😂', '🔥', '👍', '😮'];
const MORE_EMOJIS = [
    '😢', '👏', '🎉', '💯', '🙏',
    '😍', '🤯', '😎', '🤣', '🥳',
    '🤝', '💀', '👀', '🙌', '✨',
    '🤡', '🥶', '😈', '🤔', '🫡',
    '😭', '😡', '🤩', '🫶', '⚡',
];

export const SwipeableMessage = ({ msg, onReply, onReact }) => {
    const [translateX, setTranslateX] = useState(0);
    const [showPicker, setShowPicker] = useState(false);
    const [showMore, setShowMore] = useState(false);
    const containerRef = useRef(null);
    const touchStartX = useRef(0);
    const touchCurrentX = useRef(0);
    const isSwiping = useRef(false);

    useEffect(() => {
        if (!showPicker && !showMore) return;
        const handleOutside = (e) => {
            if (!e.target.closest?.('[data-emoji-zone]')) {
                setShowPicker(false);
                setShowMore(false);
            }
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('touchstart', handleOutside);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('touchstart', handleOutside);
        };
    }, [showPicker, showMore]);

    const togglePicker = () => {
        if (showPicker || showMore) {
            setShowPicker(false);
            setShowMore(false);
        } else {
            setShowPicker(true);
        }
    };

    const handleTouchStart = (e) => {
        touchStartX.current = e.touches[0].clientX;
        touchCurrentX.current = e.touches[0].clientX;
        isSwiping.current = true;
    };

    const handleTouchMove = (e) => {
        if (!isSwiping.current) return;
        touchCurrentX.current = e.touches[0].clientX;
        const diff = touchCurrentX.current - touchStartX.current;

        if (diff > 0 && diff < 80) {
            setTranslateX(diff);
        }
    };

    const handleTouchEnd = () => {
        isSwiping.current = false;
        if (translateX > 45) {
            onReply(msg);
            if (navigator.vibrate) navigator.vibrate(20);
        }
        setTranslateX(0);
    };

    const isMe = msg.sender === "me";
    const activeReactions = msg.reactions
        ? Object.entries(msg.reactions).filter(([, users]) => Array.isArray(users) && users.length > 0)
        : [];

    return (
        <div
            className="relative group flex items-center select-text anim-rise"
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        >
            {/* Swipe Reply Indicator */}
            <div
                className={`absolute left-0 transition-opacity duration-200 flex items-center justify-center ${translateX > 20 ? 'opacity-100' : 'opacity-0'}`}
                style={{ transform: `translateX(${Math.min(translateX - 28, 12)}px)`, color: 'var(--acc)' }}
            >
                <Reply size={18} />
            </div>

            <div
                className={`flex w-full ${isMe ? "justify-end" : "justify-start"} transition-transform duration-150 ease-out`}
                style={{ transform: `translateX(${translateX}px)` }}
            >
                {/* Hover Actions (for Stranger messages) */}
                {!isMe && (
                    <div data-emoji-zone className={`hidden md:flex ${showPicker || showMore ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} items-center gap-0.5 px-1.5 transition-opacity`}>
                        {onReact && msg.id && (
                            <button
                                type="button"
                                onClick={togglePicker}
                                className="flex items-center justify-center p-1 bg-transparent border-0 cursor-pointer"
                                style={{ color: showPicker || showMore ? 'var(--acc)' : 'var(--dim)' }}
                                title={showPicker || showMore ? 'Close reactions' : 'React'}
                            >
                                {showPicker || showMore ? <X size={15} /> : <SmilePlus size={15} />}
                            </button>
                        )}
                        <button
                            type="button"
                            onClick={() => onReply(msg)}
                            className="flex items-center justify-center p-1 bg-transparent border-0 cursor-pointer"
                            style={{ color: 'var(--dim)' }}
                            title="Reply"
                        >
                            <Reply size={15} />
                        </button>
                    </div>
                )}

                <div data-emoji-zone className={`max-w-[80%] sm:max-w-[70%] flex flex-col ${isMe ? "items-end" : "items-start"}`}>
                    {/* Quoted Reply Context */}
                    {msg.replyTo && (
                        <div
                            className="text-xs px-3 py-1.5 rounded-xl mb-1 flex flex-col max-w-full"
                            style={{
                                backgroundColor: 'var(--panel)',
                                border: '1px dashed var(--line-2)',
                                borderLeft: '3px solid var(--acc)',
                                color: 'var(--soft)',
                            }}
                        >
                            <span className="f-px text-[9px]" style={{ color: 'var(--acc)' }}>
                                {msg.replyTo.sender === "me" ? "you" : "stranger"}
                            </span>
                            <span className="truncate max-w-[200px] sm:max-w-[260px]">{msg.replyTo.text}</span>
                        </div>
                    )}

                    {/* Message Bubble */}
                    <div
                        onDoubleClick={() => onReact && msg.id && togglePicker()}
                        className="px-3.5 py-2.5 rounded-[14px] text-[14.5px] leading-snug break-words"
                        style={
                            isMe
                                ? {
                                      backgroundColor: 'var(--lime)',
                                      color: 'var(--dark)',
                                      border: 'var(--b) solid var(--dark)',
                                      boxShadow: '0 2px 0 0 var(--lime-d)',
                                      borderTopRightRadius: '4px',
                                  }
                                : {
                                      backgroundColor: 'var(--panel-2)',
                                      color: 'var(--ink)',
                                      border: 'var(--b) solid var(--line-2)',
                                      boxShadow: '0 2px 0 0 var(--line)',
                                      borderTopLeftRadius: '4px',
                                  }
                        }
                    >
                        {msg.text}
                    </div>

                    {/* Active Reactions */}
                    {activeReactions.length > 0 && (
                        <div className={`flex flex-wrap gap-1 pt-1 ${isMe ? 'justify-end' : 'justify-start'}`}>
                            {activeReactions.map(([emoji, users]) => (
                                <button
                                    key={emoji}
                                    type="button"
                                    onClick={() => onReact && msg.id && onReact(msg.id, emoji)}
                                    className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold cursor-pointer transition-transform active:scale-95"
                                    style={{
                                        backgroundColor: 'var(--panel)',
                                        border: '1.2px solid var(--line-2)',
                                        color: 'var(--ink)',
                                    }}
                                >
                                    <span>{emoji}</span>
                                    {users.length > 1 && <span className="f-mono text-[10px]">{users.length}</span>}
                                </button>
                            ))}
                        </div>
                    )}

                    {/* Quick Reaction Picker (on hover, smile icon click, or double-tap) */}
                    {onReact && msg.id && (
                        <div
                            className={`${showPicker || showMore ? 'flex flex-col' : 'hidden group-hover:flex flex-col'} ${isMe ? 'items-end' : 'items-start'} gap-1 pt-1`}
                        >
                            <div
                                className="flex items-center gap-1 px-2 py-1 rounded-full anim-rise"
                                style={{
                                    backgroundColor: 'var(--panel)',
                                    border: '1.4px solid var(--acc-line)',
                                    boxShadow: '0 2px 0 0 var(--sh)',
                                }}
                            >
                                {REACTION_EMOJIS.map((em) => (
                                    <button
                                        key={em}
                                        type="button"
                                        onClick={() => {
                                            onReact(msg.id, em);
                                            setShowPicker(false);
                                            setShowMore(false);
                                        }}
                                        className="bg-transparent border-0 p-1 text-sm leading-none cursor-pointer hover:scale-125 transition-transform"
                                    >
                                        {em}
                                    </button>
                                ))}
                                <button
                                    type="button"
                                    onClick={() => setShowMore((m) => !m)}
                                    className="w-6 h-6 rounded-full inline-flex items-center justify-center text-xs font-extrabold cursor-pointer transition-transform active:scale-90"
                                    style={{
                                        backgroundColor: showMore ? 'var(--lime)' : 'var(--panel-2)',
                                        color: showMore ? 'var(--dark)' : 'var(--ink)',
                                        border: '1.2px solid var(--line-2)',
                                    }}
                                    title="More emojis"
                                >
                                    {showMore ? '−' : '+'}
                                </button>
                            </div>
                            {showMore && (
                                <div
                                    className="grid grid-cols-5 gap-1 p-2 rounded-[14px] anim-rise"
                                    style={{
                                        backgroundColor: 'var(--panel)',
                                        border: '1.4px solid var(--acc-line)',
                                        boxShadow: '0 3px 0 0 var(--sh)',
                                    }}
                                >
                                    {MORE_EMOJIS.map((em) => (
                                        <button
                                            key={em}
                                            type="button"
                                            onClick={() => {
                                                onReact(msg.id, em);
                                                setShowPicker(false);
                                                setShowMore(false);
                                            }}
                                            className="bg-transparent border-0 p-1 text-base leading-none cursor-pointer hover:scale-125 transition-transform"
                                        >
                                            {em}
                                        </button>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}
                </div>

                {/* Hover Actions (for My messages) */}
                {isMe && (
                    <div data-emoji-zone className={`hidden md:flex ${showPicker || showMore ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'} items-center gap-0.5 px-1.5 transition-opacity`}>
                        <button
                            type="button"
                            onClick={() => onReply(msg)}
                            className="flex items-center justify-center p-1 bg-transparent border-0 cursor-pointer"
                            style={{ color: 'var(--dim)' }}
                            title="Reply"
                        >
                            <Reply size={15} />
                        </button>
                        {onReact && msg.id && (
                            <button
                                type="button"
                                onClick={togglePicker}
                                className="flex items-center justify-center p-1 bg-transparent border-0 cursor-pointer"
                                style={{ color: showPicker || showMore ? 'var(--acc)' : 'var(--dim)' }}
                                title={showPicker || showMore ? 'Close reactions' : 'React'}
                            >
                                {showPicker || showMore ? <X size={15} /> : <SmilePlus size={15} />}
                            </button>
                        )}
                    </div>
                )}
            </div>
        </div>
    );
};

export default SwipeableMessage;
