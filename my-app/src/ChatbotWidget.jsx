import React, { useState, useRef, useEffect } from "react";
import axios from "axios";
import { FaComments, FaTimes } from "react-icons/fa";
import "./ChatbotWidget.css";
function ChatbotWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([
    { id: 1, from: "bot", text: "Hi! I'm your AR Pharmacy AI assistant. I can help you with:\n• Medicine recommendations based on symptoms\n• Information about medicines\n• General health advice\n\nHow can I help you today?" }
  ]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const scrollRef = useRef(null);

  // always scroll to bottom when messages change
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
  }, [messages, open]);

  // helper to push a bot-message
  const botSay = (text) => setMessages((m) => [...m, { id: Date.now() + Math.random(), from: "bot", text }]);

  const askBackend = async () => {
    if (!input.trim() || loading) return;
    const userTxt = input.trim();
    setMessages((m) => [...m, { id: Date.now() + Math.random(), from: "user", text: userTxt }]);
    setInput("");
    setLoading(true);

    try {
      // Check if it's a general question or greeting
      const lowerInput = userTxt.toLowerCase();

      if (lowerInput.includes('hello') || lowerInput.includes('hi') || lowerInput.includes('hey')) {
        botSay("Hello! I'm here to help you with medicine recommendations and health questions. What symptoms are you experiencing?");
        setLoading(false);
        return;
      }

      if (lowerInput.includes('thank') || lowerInput.includes('thanks')) {
        botSay("You're welcome! Feel free to ask if you have any other health questions. Stay healthy! 😊");
        setLoading(false);
        return;
      }

      if (lowerInput.includes('how are you') || lowerInput.includes('how do you work')) {
        botSay("I'm doing great! I'm an AI assistant trained to help with medicine recommendations. I analyze your symptoms and suggest appropriate medicines from our pharmacy database. What symptoms can I help you with?");
        setLoading(false);
        return;
      }

      // For symptom-based queries, call the AI API
      const res = await axios.post("http://localhost:5000/api/ai/recommend", { symptoms: userTxt });
      console.log('AI Response:', res.data); // Debug log

      const list = res.data.data?.recommendations ?? [];
      if (list.length) {
        const meds = list
          .slice(0, 5) // Show top 5 recommendations
          .map((r, i) => {
            const symptoms = Array.isArray(r.medicine.symptoms)
              ? r.medicine.symptoms.join(', ')
              : r.medicine.symptoms || 'General symptoms';
            const price = r.medicine.pricing?.sellingPrice ? ` - ₨${r.medicine.pricing.sellingPrice}` : '';
            const prescription = r.medicine.prescriptionRequired ? ' (Prescription Required)' : '';
            return `${i + 1}. ${r.medicine.name}${price}\n   For: ${symptoms}${prescription}`;
          })
          .join("\n\n");

        botSay(`Based on your symptoms, here are my recommendations:\n\n${meds}`);

        if (list.some(r => r.medicine.prescriptionRequired)) {
          botSay("📋 Some medicines require a prescription. Please consult with a doctor or pharmacist.");
        }

        botSay("💡 You can click on any medicine name in our catalog to learn more about it.");
      } else {
        botSay("I couldn't find specific medicines for those symptoms. Here are some suggestions:\n\n• Try describing your symptoms more specifically\n• Use common terms like 'headache', 'fever', 'cough'\n• Consider consulting our pharmacist for personalized advice");
      }

      botSay("⚠️ This is AI-generated advice. Always consult a healthcare professional before taking any medication.");

    } catch (err) {
      console.error('Chatbot error:', err);
      console.error('Error details:', err.response?.data);
      botSay("I'm having trouble accessing the medicine database right now. Please try again in a moment, or contact our pharmacy directly for assistance.");
    } finally {
      setLoading(false);
    }
  };

  const handleKey = (e) => (e.key === "Enter" ? askBackend() : null);

  // graceful sign-off when widget is closed
  const toggleOpen = () => {
    if (open) botSay("Good-bye. Thanks!");
    setOpen((o) => !o);
  };

  return (
    <>
      {/* floating bubble */}
      <button className="cb-toggle" onClick={toggleOpen} aria-label="Toggle chatbot">
        {open ? <FaTimes size={24} /> : <FaComments size={24} />}
      </button>

      {/* sliding panel */}
      <div className={`cb-panel ${open ? "open" : ""}`}>
        <header className="cb-header">💊 AR Pharmacy Chatbot</header>

        <div className="cb-body" ref={scrollRef}>
          {messages.map((m) => (
            <div key={m.id} className={`cb-msg ${m.from}`}>
              {m.text.split("\n").map((l, j) => (
                <span key={`${m.id}-line-${j}`}>{l}</span>
              ))}
            </div>
          ))}
        </div>

        <div className="cb-input">
          <input
            type="text"
            placeholder="Type symptoms here…"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKey}
            disabled={loading}
          />
          <button onClick={askBackend} disabled={loading}>
            {loading ? "…" : "Send"}
          </button>
        </div>
      </div>
    </>
  );
}

export default ChatbotWidget;