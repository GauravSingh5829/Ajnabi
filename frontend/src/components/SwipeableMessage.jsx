import React, { useState, useRef } from 'react';
import { Reply } from 'lucide-react';

export const SwipeableMessage = ({ msg, onReply }) => {
    const [translateX, setTranslateX] = useState(0);
    const touchStartX = useRef(0);
    const touchCurrentX = useRef(0);
    const isSwiping = useRef(false);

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
                {/* Hover Reply Button (for Stranger messages) */}
                {!isMe && (
                    <button
                        type="button"
                        onClick={() => onReply(msg)}
                        className="hidden md:flex opacity-0 group-hover:opacity-100 items-center justify-center px-2 transition-opacity bg-transparent border-0 cursor-pointer"
                        style={{ color: 'var(--dim)' }}
                        title="Reply"
                    >
                        <Reply size={15} />
                    </button>
                )}

                <div className={`max-w-[80%] sm:max-w-[70%] flex flex-col ${isMe ? "items-end" : "items-start"}`}>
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
                </div>

                {/* Hover Reply Button (for My messages) */}
                {isMe && (
                    <button
                        type="button"
                        onClick={() => onReply(msg)}
                        className="hidden md:flex opacity-0 group-hover:opacity-100 items-center justify-center px-2 transition-opacity bg-transparent border-0 cursor-pointer"
                        style={{ color: 'var(--dim)' }}
                        title="Reply"
                    >
                        <Reply size={15} />
                    </button>
                )}
            </div>
        </div>
    );
};

export default SwipeableMessage;
