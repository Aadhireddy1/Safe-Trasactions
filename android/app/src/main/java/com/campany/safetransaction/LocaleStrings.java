package com.campany.safetransaction;

import android.content.Context;

public final class LocaleStrings {

    private LocaleStrings() {}

    public static String getTitle(Context ctx, String key) {
        String lang = AppPreferences.getLanguage(ctx);
        switch (lang) {
            case "hi":
                return hi(key);
            case "te":
                return te(key);
            case "ta":
                return ta(key);
            default:
                return en(key);
        }
    }

    private static String en(String key) {
        switch (key) {
            case "dashboard": return "Dashboard";
            case "scanner": return "URL Scanner";
            case "transaction": return "Transaction Risk";
            case "history": return "Assessment History";
            case "awareness": return "Security Awareness";
            case "profile": return "User Profile";
            case "settings": return "Settings";
            case "welcome": return "Welcome";
            case "btn_settings": return "Settings";
            case "btn_sign_out": return "Sign Out";
            case "kpi_total": return "Total Security Assessments";
            case "kpi_safe": return "Safe URLs Checked";
            case "kpi_med": return "Suspicious / Medium";
            case "kpi_high": return "High-Risk Assessments";
            default: return key;
        }
    }

    private static String hi(String key) {
        switch (key) {
            case "dashboard": return "डैशबोर्ड";
            case "scanner": return "URL स्कैनर";
            case "transaction": return "लेनदेन जोखिम";
            case "history": return "मूल्यांकन इतिहास";
            case "awareness": return "सुरक्षा जागरूकता";
            case "profile": return "उपयोगकर्ता प्रोफ़ाइल";
            case "settings": return "सेटिंग्स";
            case "welcome": return "स्वागत है";
            case "btn_settings": return "सेटिंग्स";
            case "btn_sign_out": return "साइन आउट";
            case "kpi_total": return "कुल सुरक्षा आकलन";
            case "kpi_safe": return "सुरक्षित URL जांचे गए";
            case "kpi_med": return "संदिग्ध / मध्यम जोखिम";
            case "kpi_high": return "उच्च-जोखिम अलर्ट";
            default: return en(key);
        }
    }

    private static String te(String key) {
        switch (key) {
            case "dashboard": return "డ్యాష్‌బోర్డ్";
            case "scanner": return "URL స్కానర్";
            case "transaction": return "లావాదేవీ రిస్క్";
            case "history": return "అంచనా చరిత్ర";
            case "awareness": return "భద్రతా అవగాహన";
            case "profile": return "వినియోగదారు ప్రొఫైల్";
            case "settings": return "సెట్టింగ్స్";
            case "welcome": return "స్వాగతం";
            case "btn_settings": return "సెట్టింగ్స్";
            case "btn_sign_out": return "సైన్ అవుట్";
            case "kpi_total": return "మొత్తం భద్రతా అంచనాలు";
            case "kpi_safe": return "సురక్షిత URLలు";
            case "kpi_med": return "అనుమానాస్పద / మధ్యమం";
            case "kpi_high": return "అధిక-ప్రమాద అలర్ట్‌లు";
            default: return en(key);
        }
    }

    private static String ta(String key) {
        switch (key) {
            case "dashboard": return "டாஷ்போர்டு";
            case "scanner": return "URL ஸ்கேனர்";
            case "transaction": return "பரிவர்த்தனை ஆபத்து";
            case "history": return "மதிப்பீட்டு வரலாறு";
            case "awareness": return "பாதுகாப்பு விழிப்புணர்வு";
            case "profile": return "பயனர் சுயவிவரம்";
            case "settings": return "அமைப்புகள்";
            case "welcome": return "வரவேற்கிறோம்";
            case "btn_settings": return "அமைப்புகள்";
            case "btn_sign_out": return "வெளியேறு";
            case "kpi_total": return "மொத்த பாதுகாப்பு மதிப்பீடுகள்";
            case "kpi_safe": return "பாதுகாப்பான URLகள்";
            case "kpi_med": return "சந்தேக / நடுத்தர ஆபத்து";
            case "kpi_high": return "அதிக ஆபத்து எச்சரிக்கைகள்";
            default: return en(key);
        }
    }
}
