
import { useSettings } from "../context/SettingsContext";

const Footer = () => {
    const { systemName } = useSettings();

    return (
