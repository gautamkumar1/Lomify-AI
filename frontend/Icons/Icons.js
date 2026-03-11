import Image from "next/image"

export const HidePassword = () => {
    return(
         <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                        <path strokeLinecap="round" strokeLinejoin="round" d="M13.875 18.825A10.05 10.05 0 0112 19c-5 0-9-4-9-7a9.77 9.77 0 012.168-3.832M6.343 6.343A9.956 9.956 0 0112 5c5 0 9 4 9 7a9.956 9.956 0 01-3.343 4.657M15 12a3 3 0 11-6 0 3 3 0 016 0zM3 3l18 18" />
                      </svg>
    )
}

export const ShowPassword = () => {
    return (
           <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2} aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M2.062 12.348a1 1 0 010-.696 10.75 10.75 0 0119.876 0 1 1 0 010 .696 10.75 10.75 0 01-19.876 0" />
                        <circle cx="12" cy="12" r="3" />
                      </svg>
    )
}

export const LomexLogo = () => {
    return(
                      <Image
                        alt="Logo"
                        loading="lazy"
                        width="40"
                        height="40"
                        decoding="async"
                        className="h-10 w-auto"
                        src="https://lomex-ai-app.vercel.app/logo.svg"
                      />
    )
}

export const RemoveIcon = () => {
  return(
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
                    <path d="M2 3.5h10M5 3.5V2h4v1.5M4.5 3.5v7.5a1 1 0 001 1h3a1 1 0 001-1V3.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round"/>
                  </svg>
  )
}

export const DocumentIcon = () => {
  return (
                      <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="shrink-0">
                    <path d="M3 1.5h5.5L11 4v8a1 1 0 01-1 1H3a1 1 0 01-1-1v-9.5a1 1 0 011-1z" stroke="#9CA3AF" strokeWidth="1.1"/>
                    <path d="M8.5 1.5V4H11" stroke="#9CA3AF" strokeWidth="1.1"/>
                  </svg>
  )
}

export const UploadIcon = () => {
  return(
        <svg width="32" height="32" viewBox="0 0 32 32" fill="none">
        <path d="M5 4a2 2 0 012-2h11l7 7v19a2 2 0 01-2 2H7a2 2 0 01-2-2V4z" stroke={dragging ? '#3B82F6' : '#D1D5DB'} strokeWidth="1.6"/>
        <path d="M18 2v7h7" stroke={dragging ? '#3B82F6' : '#D1D5DB'} strokeWidth="1.6" strokeLinejoin="round"/>
        <path d="M11 18h10M11 22h7" stroke={dragging ? '#3B82F6' : '#D1D5DB'} strokeWidth="1.4" strokeLinecap="round"/>
      </svg>
  )
}

export const LomexAILogo = ({width='24', height='24', className = "shrink-0"}) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width={width}
      height={height}
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <rect
        width='24'
        height='24'
        rx="5"
        className="fill-[#09090B] dark:fill-white"
      />
      <path
        d="M6 7V17H15"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="stroke-white dark:stroke-[#09090B]"
      />
    </svg>
  )
}