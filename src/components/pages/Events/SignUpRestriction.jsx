import './SignUpRestriction.css';

/**
 *
 * Anyone can sign up (y/n)
 *
 * Can only sign up as backup (y/n)
 *
 * If:
 * - didn't do ___ event last week
 * - has at least ___ events
 *
 */

export default function SignUpRestriction({ anyone = true, asBackup = false }) {
    const [anyone, setAnyone] = useState(anyone);
    const [asBackup, setAsBackup] = useState(asBackup);
    const [condition, setCondition] = useState(); //define map with key and condition check in consts.js
}
