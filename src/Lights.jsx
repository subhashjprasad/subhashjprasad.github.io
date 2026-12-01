export default function Lights()
{
    return <>
        <directionalLight
            castShadow
            position={ [ 8, 8, 1 ] }
            intensity={ 1.5 }
            shadow-mapSize={ [ 800, 800 ] }
            shadow-camera-near={ 1 }
            shadow-camera-far={ 30 }
            shadow-camera-top={ 10 }
            shadow-camera-right={ 11 }
            shadow-camera-bottom={ -10 }
            shadow-camera-left={ -11 }
        />
        <ambientLight intensity={ 0.5 } />
    </>
}
