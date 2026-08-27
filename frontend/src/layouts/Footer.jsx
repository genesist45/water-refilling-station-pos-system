
import { useSettings } from "../context/SettingsContext";

const Footer = () => {
    const { systemName } = useSettings();

    return (
        <div className="bottom-0 flex justify-center items-center min-h-[50px] w-full border border-gray-300">
            <p className="text-primary-500 text-[13px]">Copyright @2025 <span className="font-medium text-blue-700">{systemName}</span>. All rights reserved</p>
        </div>
    );
}

export default Footer;
