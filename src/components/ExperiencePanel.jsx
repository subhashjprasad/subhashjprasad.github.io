import { useEffect, useRef } from 'react'

export default function ExperiencePanel({ experience, onClose }) {
    const dialog = useRef()
    useEffect(() => {
        dialog.current.showModal()
    }, [])

    return <dialog ref={dialog} className="experience-panel" data-experience={experience.id} aria-labelledby="experience-title"
        onCancel={event => { event.preventDefault(); onClose() }}
        onClick={event => { if (event.target === dialog.current) onClose() }}>
        <div className="experience-panel-content">
            <button className="experience-close" onClick={onClose} aria-label="Close experience">×</button>
            <p className="experience-eyebrow">EXPERIENCE {experience.number} / INDUSTRY</p>
            <div className="experience-mark" aria-hidden="true">{experience.mark}<span>↗</span></div>
            <h2 id="experience-title">{experience.company}</h2>
            <p className="experience-role">{experience.role}</p>
            <div className="experience-meta"><span>{experience.period}</span><span>{experience.location}</span></div>
            <div className="experience-rule" />
            {experience.bullets.map(text => <p className="experience-description" key={text}>{text}</p>)}
            <div className="experience-tags">{experience.skills.map(skill => <span key={skill}>{skill}</span>)}</div>
            <p className="experience-art-note">{experience.sculpture}<br /><span>{experience.sculptureDescription}</span></p>
            <button className="experience-return" onClick={onClose}>Back to exploring <span aria-hidden="true">↗</span></button>
        </div>
    </dialog>
}
