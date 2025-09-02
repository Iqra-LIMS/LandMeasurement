import React, { useState, useRef, useEffect } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Alert, ToastAndroid, FlatList, TextInput, Modal, useColorScheme, ActivityIndicator, BackHandler, StatusBar } from 'react-native';
import MapView, { LatLng, Marker, Polygon, PROVIDER_GOOGLE } from 'react-native-maps';
import Geolocation from '@react-native-community/geolocation';
import { check, request, PERMISSIONS, RESULTS, openSettings } from 'react-native-permissions';
import { Picker } from '@react-native-picker/picker';
import { BannerAd, RewardedAd, InterstitialAd, TestIds, AdEventType, RewardedAdEventType, BannerAdSize, } from 'react-native-google-mobile-ads';
import mobileAds from 'react-native-google-mobile-ads';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';


export default function App() {

  const colorScheme = useColorScheme();
  const textColor = colorScheme === 'dark' ? 'white' : 'black';
  type Coordinate = {
    latitude: number;
    longitude: number;
  };

  const [coordinates, setCoordinates] = useState<Coordinate[]>([]);
  const [markingField, setMarkingField] = useState(false);
  const mapRef = useRef(null);
  const [modalMessage, setModalMessage] = useState('');
  const [modalVisible, setModalVisible] = useState(false);
  const [latLng, setLatLng] = useState<string | null>(null);
  const [location, setLocation] = useState<string | null>(null);
  const [gottenLat, setGottenLat] = useState<string | null>(null);
  const [gottenLng, setGottenLng] = useState<string | null>(null);
  const [currentLocation, setCurrentLocation] = useState<string | null>(null);
  const [region, setRegion] = useState({
    latitude: 33.5871234,
    longitude: 73.075007,
    latitudeDelta: 0.0013,
    longitudeDelta: 0.0034,
  });
  interface AreaDetails {
    area: number;
  }
  const [areaDetails, setAreaDetails] = useState<AreaDetails>({ area: 0 });
  const [selectedUnit, setSelectedUnit] = useState<Unit>('Acres');
  interface Suggestion {
    id: string;
    name: string;
    coordinates: [number, number];
    address: string;
  }

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<Suggestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [distances, setDistances] = useState<string[]>([]);


  const RequestLocationPermission = async () => {
    const permissionStatus = await check(
      PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
    );

    const showModal = (message: React.SetStateAction<string>, p0: { text: string; onPress: () => Promise<void>; }[]) => {
      setModalMessage(message);
      setModalVisible(true);
    };

    switch (permissionStatus) {
      case RESULTS.GRANTED:
        Geolocation.getCurrentPosition(
          position => {
            const { latitude, longitude } = position.coords;
            // console.log('Lattttt:', latitude);
            // console.log('Longgg:', longitude);
            setGottenLat(latitude.toString());
            setGottenLng(longitude.toString());

            const latLng = latitude.toString() + ', ' + longitude.toString();
            //console.log('User Location:', latLng);
            setCurrentLocation(latLng);
            setLatLng(latLng);
            setLocation(latLng); // Update the location state here
          },
          error => {
            ToastAndroid.showWithGravity(
              ' ❌ Failed to get your location. Please make sure your location services are enabled in phone settings.',
              ToastAndroid.LONG,
              ToastAndroid.CENTER,
            );
            showModal(
              'Failed to get your location. Please make sure your location services are enabled in phone settings.',
              //  [{ text: 'OK', onPress: () => RequestLocationPermission() }]
              [{ text: 'Open Settings', onPress: () => openSettings() }],
            );
          },
        );
        break;
      case RESULTS.DENIED:
        const requestResult = await request(
          PERMISSIONS.ANDROID.ACCESS_FINE_LOCATION,
          // PERMISSIONS.ANDROID.READ_MEDIA_IMAGES,
        );
        if (requestResult === RESULTS.GRANTED) {
          Geolocation.getCurrentPosition(
            position => {
              const { latitude, longitude } = position.coords;
              const latLng = `${latitude}, ${longitude}`;

              setGottenLat(latitude.toString());
              setGottenLng(longitude.toString());
              setLatLng(latLng);
              setLocation(latLng); // Update the location state here
            },
            error => {
              ToastAndroid.showWithGravity(
                ' ❌ Failed to get your location. Please make sure your location services are enabled in phone settings.',
                ToastAndroid.LONG,
                ToastAndroid.CENTER,
              );
              showModal(
                'Failed to get your location. Please make sure your location services are enabled in phone settings.',
                // [{ text: 'OK', onPress: () => RequestLocationPermission() }]
                [{ text: 'Open Settings', onPress: () => openSettings() }],
              );
            },
          );
        } else {
          //console.log('Permission denied.');
          ToastAndroid.showWithGravity(
            ' ❌ Location permission denied. Some features may not work properly without it. Please grant permission',
            ToastAndroid.LONG,
            ToastAndroid.CENTER,
          );
          showModal(
            'Location permission denied. Some features may not work properly without it. Please grant permission',
            //    [{ text: 'OK', onPress: () => RequestLocationPermission() }]
            [{ text: 'Open Settings', onPress: () => openSettings() }],
          );
        }
        break;
      default:
        //console.log('Permission is denied and not requestable anymore.');
        ToastAndroid.showWithGravity(
          ' ❌ Permission is denied. Please make sure your location services are enabled in phone settings.',
          ToastAndroid.LONG,
          ToastAndroid.CENTER,
        );
        showModal(
          'Permission is denied. Please make sure your location services are enabled in phone settings.',
          //   [{ text: 'OK', onPress: () => RequestLocationPermission() }]
          [{ text: 'Open Settings', onPress: () => openSettings() }],
        );
        await new Promise(resolve => setTimeout(resolve, 100));
        break;
    }
  }; //request location ends
  useEffect(() => {
    RequestLocationPermission();
  }, []);

  useEffect(() => {
    if (currentLocation) {
      console.log('Updated Current Location:', currentLocation);
    }
  }, [currentLocation]);

  useEffect(() => {
    //console.log('Location updated on initial screen : ', gottenLat, gottenLng);
    if (gottenLat && gottenLng) {
      setRegion({
        latitude: parseFloat(gottenLat),
        longitude: parseFloat(gottenLng),

        latitudeDelta: 0.0013,
        longitudeDelta: 0.0034,
      });
    }
  }, [gottenLat, gottenLng]);

  const origin = { latitude: region?.latitude, longitude: region?.longitude };
  //console.log('Origin:', origin);


  const handlePress = (event: { nativeEvent: { coordinate: any; }; }) => {
    if (markingField) {
      const { coordinate } = event.nativeEvent;
      const { latitude, longitude } = coordinate;
      setCoordinates([...coordinates, { latitude, longitude }]);
    }
  };


  const toggleMarkingField = () => {
    setMarkingField(!markingField);
    setCoordinates([]);
  };

  function deleteMarker() {
    if (coordinates.length > 0) {
      const newArray = coordinates.slice(0, -1);
      setCoordinates(newArray);
    }
  }

  function handleMarkerDrag(index: number, coordinate: LatLng) {
    const updatedCoordinates = [...coordinates];
    updatedCoordinates[index] = coordinate;
    setCoordinates(updatedCoordinates);
  }
  useEffect(() => {
    calculateDistances();
  }, [coordinates]); // Recalculate distances when coordinates change

  const calculateDistances = () => {
    const newDistances = coordinates.map((p1, i) => {
      const p2 = coordinates[(i + 1) % coordinates.length]; // Next or first point for closure
      const distance = getDistance(p1, p2);
      return distance.toFixed(2); // 2 decimal places
    });
    setDistances(newDistances);
  };

  const getDistance = (p1: LatLng, p2: LatLng) => {
    const R = 6371; // Radius of the earth in km
    const dLat = deg2rad(p2.latitude - p1.latitude);
    const dLon = deg2rad(p2.longitude - p1.longitude);
    const a =
      Math.sin(dLat / 2) * Math.sin(dLat / 2) +
      Math.cos(deg2rad(p1.latitude)) *
      Math.cos(deg2rad(p2.latitude)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    const distance = R * c * 1000; // Convert km to meters
    return distance;
  };

  const deg2rad = (deg: number) => {
    return deg * (Math.PI / 180);
  };

  function convertToMeters(latitude: number, longitude: number) {
    //console.log(latitude, longitude, 'convert to meters');
    const latMeters = latitude * 111000;
    const lonMeters = longitude * 111000;
    return [latMeters, lonMeters];
  }

  function calculateArea(coordinates: any[]) {
    const n = coordinates.length;
    let area = 0;

    const convertedCoordinates = coordinates.map(coord =>
      convertToMeters(coord[0], coord[1]),
    );

    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      area += convertedCoordinates[i][0] * convertedCoordinates[j][1];
      area -= convertedCoordinates[j][0] * convertedCoordinates[i][1];
    }

    area = Math.abs(area) / 2;
    return area.toFixed(4);
  }
  const getMidpoint = (p1: { latitude: any; longitude: any; }, p2: { latitude: any; longitude: any; }) => {
    return {
      latitude: (p1.latitude + p2.latitude) / 2,
      longitude: (p1.longitude + p2.longitude) / 2,
    };
  };

  useEffect(() => {
    if (coordinates.length > 2) {
      const convertedCoordinates = coordinates.map(coord => [coord.latitude, coord.longitude]);
      const area = calculateArea(convertedCoordinates); // Ensure this returns a number
      setAreaDetails(prevDetails => ({
        ...prevDetails,
        area: Number(area), // Convert to number if necessary
      }));
    }
  }, [coordinates]);


  type Unit = 'Acres' | 'Kanal' | 'Squarefoot' | 'Squaremeter' | 'Hectare' | 'Yard' | 'Marla';
  const convertArea = (area: number, unit: Unit) => {
    const conversionFactors = {
      Acres: 0.000247105,
      Kanal: 0.000225,
      Squarefoot: 10.7639,
      Squaremeter: 1,
      Hectare: 0.0001,
      Yard: 1.19599,
      Marla: 0.0395369,
    };
    return area * (conversionFactors[unit] || 1);
  };
  const convertedArea = convertArea(areaDetails.area, selectedUnit as Unit);

  const unitShortNames = {
    Acres: 'ac',
    Kanal: 'kn',
    Squarefoot: 'sq ft',
    Squaremeter: 'm²',
    Hectare: 'ha',
    Yard: 'yd²',
    Marla: 'mrl',
  };

  const fetchSuggestions = async (text: string) => {
    if (!text.trim()) {
      setSuggestions([]);
      return;
    }
    try {
      setLoading(true);
      const response = await fetch(
        `https://api.mapbox.com/search/geocode/v6/forward?q=${encodeURIComponent(text)}&proximity=ip&access_token=pk.eyJ1IjoiaXFyYS0xMiIsImEiOiJjbTBsejNzencwYmhmMmpzOGo2YjBscWx0In0.uVZ01016jRsllcutrQASow`
      );

      const data = await response.json();
      console.log("Received location suggestions:", data);
      const results: Suggestion[] = data.features.map((feature: any) => {
        const { geometry, properties } = feature;

        return {
          name: properties?.name || "Unknown",
          coordinates: geometry?.coordinates || [0, 0],
          address: properties?.full_address || "",
        };
      });

      setSuggestions(results);
    } catch (error) {
      console.error("Error fetching location suggestions:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleInputChange = (text: string) => {
    setQuery(text);
    fetchSuggestions(text);
  };

  const handleSelectSuggestion = (location: any) => {
    setQuery(location.name); // Update the search query to the selected location's name
    setSuggestions([]); // Clear suggestions after selection

    setRegion({
      latitude: location.coordinates[1], // Latitude from the selected location
      longitude: location.coordinates[0], // Longitude from the selected location
      latitudeDelta: 0.01, // Adjust as needed for zoom level
      longitudeDelta: 0.01, // Adjust as needed for zoom level
    });

    console.log("Selected location:", location);
  };

  const [interstitialAdInstance, setInterstitialAdInstance] = useState<InterstitialAd | null>(null);

  useEffect(() => {
    // Initialize mobile ads
    mobileAds()
      .initialize()
      .then(() => {
        console.log('Google Mobile Ads initialized');
      })
      .catch(err => {
        console.error('Google Mobile Ads initialization failed:', err);
      });

    // Initialize interstitial ad
    initInterstitialAd();
  }, []);

  const initInterstitialAd = () => {

    const interstitialAd = InterstitialAd.createForAdRequest('ca-app-pub-5635365736523222/7638063892', {
      requestNonPersonalizedAdsOnly: true,
    });


    // Set event listeners for the interstitial ad
    interstitialAd.addAdEventListener(AdEventType.LOADED, () => {
      setInterstitialAdInstance(interstitialAd);
      console.log('Interstitial ad loaded');
    });

    interstitialAd.addAdEventListener(AdEventType.ERROR, (error) => {
      console.error('Interstitial ad failed to load:', error);
    });

    interstitialAd.addAdEventListener(AdEventType.CLOSED, () => {
      console.log('Interstitial ad closed');
      setInterstitialAdInstance(null); // Reset instance after closing
      interstitialAd.load(); // Reload the ad for future use
    });

    // Load the ad initially
    interstitialAd.load();
  };

  const showInterstitialAd = () => {
    if (interstitialAdInstance) {
      interstitialAdInstance.show();
    } else {
      console.log('Interstitial ad is not ready yet');
    }
  };

  const resetField = () => {
    setCoordinates([]);
    console.log('Reset fields triggered');
    showInterstitialAd();
  };



  const [modalsVisible, setModalsVisible] = useState(false);
  const [fieldName, setFieldName] = useState('');
  const [savedFarms, setSavedFarms] = useState<{ id: string; name: string; coordinates: number[][][] }[]>([]);
  const [selectedFarm, setSelectedFarm] = useState('');
  const [farmCoordinates, setFarmCoordinates] = useState<number[][] | null>(null);

  useEffect(() => {
    loadSavedFarms();
  }, []);

  const loadSavedFarms = async () => {
    try {
      const existingFields = await AsyncStorage.getItem('savedFields');
      const fields: { id: string; name: string; coordinates: number[][][] }[] =
        existingFields ? JSON.parse(existingFields) : [];
      // const fields = existingFields ? JSON.parse(existingFields) : [];

      if (!Array.isArray(fields)) {
        throw new Error('Invalid data format');
      }

      setSavedFarms(fields);
      console.log('ddssssssa', savedFarms)

    }

    catch (error) {
      console.error('Error loading saved farms:', error);
      setSavedFarms([]);
    }
  };

  // useEffect(() => {
  //   if (selectedFarm) {
  //     const farm = savedFarms.find(f => f.name === selectedFarm);
  //     if (farm && farm.coordinates.every((coord) => coord.length === 2)) {
  //       setFarmCoordinates(farm.coordinates[0]);
  //     } else {
  //       console.error('Invalid coordinates format or farm not found');
  //     }
  //   }
  // }, [selectedFarm]);


  const handleFarmSelection = (farmId: string) => {
    const selected = savedFarms.find(farm => farm.id === farmId);
    console.log('Selected Farm:', selected); // Debugging

    if (!selected || !Array.isArray(selected.coordinates) || selected.coordinates.length === 0) {
      Alert.alert("Invalid coordinates format or farm not found");
      return;
    }

    // Ensure coordinates are in { latitude, longitude } format
    const formattedCoordinates = selected.coordinates[0].map(([lat, lng]) => ({
      latitude: lat,
      longitude: lng,
    }));

    setSelectedFarm(selected.id);
    setFarmCoordinates(formattedCoordinates.map(({ latitude, longitude }) => [latitude, longitude]));
    setRegion({
      latitude: formattedCoordinates[0].latitude,
      longitude: formattedCoordinates[0].longitude,
      latitudeDelta: 0.013,
      longitudeDelta: 0.013,
    });
  };

  const saveLandMarking = () => {
    if (coordinates.length >= 3) {
      setModalsVisible(true);
    } else {
      Alert.alert('Mark At least 3 Points to Register Your Field.');
    }
  };

  const saveFieldData = async () => {
    if (!fieldName.trim()) {
      Alert.alert('Please enter a field name.');
      return;
    }

    const convertedCoordinates = coordinates.map(coord => [coord.latitude, coord.longitude]);
    const farm_boundary = [convertedCoordinates];

    const fieldData = {
      id: Date.now().toString(),
      name: fieldName,
      coordinates: farm_boundary,
    };

    try {
      const existingFields = await AsyncStorage.getItem('savedFields');
      const fields: { id: string; name: string; coordinates: number[][][] }[] =
        existingFields ? JSON.parse(existingFields) : [];
      // const fields = existingFields ? JSON.parse(existingFields) : [];

      if (!Array.isArray(fields)) {
        throw new Error('Invalid data format');
      }

      fields.push(fieldData);

      console.log(fields, 'fdjfj')

      await AsyncStorage.setItem('savedFields', JSON.stringify(fields));
      Alert.alert('Farm data saved successfully!');

      setSavedFarms(fields);
      console.log('hhhjhn', savedFarms)
      setModalsVisible(false);
      setFieldName('');
      setCoordinates([]);
      setAreaDetails({ area: 0 });
      setMarkingField(false);


    } catch (error) {
      console.error('Error saving field data:', error);
    }
  };


  useEffect(() => {
    const backAction = () => {
      // Reset all your states here
      setSelectedFarm("");
      setFieldName('');
      setRegion({
        latitude: 33.5871234,
        longitude: 73.075007,
        latitudeDelta: 0.0013,
        longitudeDelta: 0.0013
      })
      setCoordinates([]);
      setFarmCoordinates(null);
      setMarkingField(false);
      // setSavedFarms([]); // Clear saved farms if needed

      return true; // Prevent default back action
    };

    const backHandler = BackHandler.addEventListener('hardwareBackPress', backAction);

    return () => backHandler.remove();
  }, []);
  const isDarkMode = useColorScheme() === 'dark';

  return (
    <SafeAreaProvider>
      <StatusBar
        translucent={false}
        backgroundColor="#e2e2e2ff"
        barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      <SafeAreaView style={{ flex: 1, backgroundColor: '#cececeff' }} edges={['top', 'left', 'right']}>

        <View style={styles.mapContainer}>

          <MapView
            ref={mapRef}
            style={styles.map}
            mapType="hybrid"
            showsUserLocation={true}
            scrollEnabled={true}
            showsCompass={true}
            onPress={handlePress}
            provider={PROVIDER_GOOGLE}
            region={region}
          >
            <Marker coordinate={origin}
              title="Current Location"
              pinColor="#626211"
            />

            <Marker
              coordinate={{
                latitude: region.latitude,
                longitude: region.longitude,
              }}
              title="Selected Location"
              pinColor="#626211"
            />

            {coordinates.map((coordinate, index) => (
              <Marker
                key={index}
                coordinate={coordinate}
                title={`Marker ${index + 1}`}
                pinColor="#626211"
                draggable
                onDrag={event =>
                  handleMarkerDrag(index, event.nativeEvent.coordinate)
                }
              />
            ))}
            {coordinates.length > 1 && (
              <Polygon
                coordinates={coordinates}
                strokeColor="#626211"
                fillColor="rgba(255,255,0,0.3)"
              />
            )}

            {coordinates.map((_, index) => {
              const midpoint = getMidpoint(
                coordinates[index],
                coordinates[(index + 1) % coordinates.length]
              );
              return (
                <Marker
                  key={`distance-${index}`}
                  coordinate={midpoint} // Set the geographic position
                  tracksViewChanges={false} // Optimize marker rendering
                >
                  <View style={{ backgroundColor: 'white', padding: 4, borderRadius: 4 }}>
                    <Text style={{ fontSize: 10, color: 'black' }}>
                      {`${distances[index] || "Calculating..."} meters`}
                    </Text>
                  </View>
                </Marker>
              );

            })}

            {farmCoordinates && farmCoordinates.length > 0 && (
              <Polygon
                coordinates={farmCoordinates.map(([lat, lng]) => ({ latitude: lat, longitude: lng }))}
                strokeColor="blue"
                fillColor="rgba(0, 150, 255, 0.3)"
              />
            )}

          </MapView>
          <View style={{ marginTop: 10, width: "80%", left: 10 }}>
            <TextInput
              value={query}
              onChangeText={handleInputChange}
              placeholder="Search for a location"
              placeholderTextColor={"black"}
              style={{
                height: 40,
                borderColor: "#626211",
                borderWidth: 1,
                paddingHorizontal: 8,
                backgroundColor: "rgba(255, 255, 255, 0.6)",
                borderRadius: 8,
                color: "black",
              }}
            />
            {loading ? (

              <ActivityIndicator size="large" color="yellow" />

            ) : (
              <FlatList
                data={suggestions}
                keyExtractor={(item) => item.id}
                renderItem={({ item }) => (
                  <TouchableOpacity onPress={() => handleSelectSuggestion(item)}>
                    <Text style={{ padding: 8, backgroundColor: "rgba(255, 255, 255, 0.6)", borderRadius: 8, fontSize: 16, fontWeight: "bold", color: "black" }}>
                      {item.name} {item.address}
                    </Text>
                  </TouchableOpacity>
                )}
              />
            )}
          </View>

          {markingField && (
            <View style={styles.overlayContainer}>
              <View style={styles.pickerContainer}>
                <Picker
                  selectedValue={selectedUnit}
                  onValueChange={itemValue => setSelectedUnit(itemValue)}
                  mode="dropdown"
                  dropdownIconColor={"black"}
                  style={styles.picker}
                >
                  {['Acres', 'Kanal', 'Squarefoot', 'Squaremeter', 'Hectare', 'Yard', 'Marla'].map(unit => (
                    <Picker.Item key={unit} label={unit} value={unit} style={{ color: textColor }} />
                  ))}
                </Picker>
              </View>
              <Text style={styles.areaText}>
                Area: {convertedArea.toFixed(2)} {unitShortNames[selectedUnit]}
              </Text>
            </View>
          )}

          {!markingField && (

            <View style={[styles.pickerContainer, {
              backgroundColor: 'rgba(255, 255, 255, 0.6)',
              borderRadius: 8, width: "80%", left: 10, marginTop: 10, justifyContent: "center"
            }]}>
              <Picker
                selectedValue={selectedFarm}
                onValueChange={(itemValue) => handleFarmSelection(itemValue)}
                mode="dropdown"
                dropdownIconColor={"black"}
                style={{ color: "black", height: 50, alignItems: "center", justifyContent: "center", padding: 10 }}
              >
                <Picker.Item label="Select a Farm" value="" style={{ color: textColor, padding: 10, borderRadius: 8, fontSize: 16, fontWeight: "bold" }} />
                {Array.isArray(savedFarms) && savedFarms.map((farm, index) => (
                  <Picker.Item key={index} label={farm.name} value={farm.id} style={{ color: textColor }} />
                ))}
              </Picker>
            </View>
          )}

          <View style={styles.buttonContainer}>
            {!markingField && (
              <TouchableOpacity onPress={toggleMarkingField} style={styles.markFieldButton}>
                <Text style={styles.textbtn}>Start Land Marking</Text>
              </TouchableOpacity>
            )}

            {markingField && (
              <>
                <TouchableOpacity onPress={saveLandMarking} style={styles.btn}>
                  <Text style={styles.textbtn}>Save Land</Text>
                </TouchableOpacity>

                <Modal visible={modalsVisible} transparent animationType="slide">
                  <View style={styles.modalContainer}>
                    <View style={styles.modalContent}>
                      <TextInput
                        style={styles.input}
                        placeholder="Enter Farm Name"
                        placeholderTextColor={"black"}
                        value={fieldName}
                        onChangeText={setFieldName}
                      />
                      <View style={{ flexDirection: 'row', justifyContent: 'space-evenly', marginTop: 10 }}>
                        <TouchableOpacity onPress={saveFieldData} style={styles.saveBtn}>
                          <Text style={styles.textbtn}>Save</Text>
                        </TouchableOpacity>
                        <TouchableOpacity onPress={() => setModalVisible(false)} style={styles.cancelBtn}>
                          <Text style={styles.textbtn}>Cancel</Text>
                        </TouchableOpacity>
                      </View>
                    </View>
                  </View>
                </Modal>

                <TouchableOpacity onPress={deleteMarker} style={styles.btn}>
                  <Text style={styles.textbtn}>Delete Node</Text>
                </TouchableOpacity>

                <TouchableOpacity onPress={resetField} style={styles.btn}>
                  <Text style={styles.textbtn}>Reset</Text>
                </TouchableOpacity>

              </>
            )}
          </View>
      </View>
      </SafeAreaView>

    </SafeAreaProvider>

  )
}

const styles = StyleSheet.create({

  container: {
    flex: 1,
    flexDirection: 'column',
  },
  searchBar: {
    padding: 4,
    backgroundColor: '#fff',
  },
  bannerContainer: {
    position: 'absolute',
    bottom: 20,
    alignSelf: 'center',
  },
  input: {
    height: 40,
    borderColor: '#ccc',
    borderWidth: 1,
    borderRadius: 5,
    paddingHorizontal: 10,
    color: 'black',
  },
  mapContainer: {
    flex: 1,
  },
  map: {
    flex: 1,
    ...StyleSheet.absoluteFillObject,
  },
  footer: {
    height: 0,
    backgroundColor: '#333',
    justifyContent: 'center',
    alignItems: 'center',
  },
  footerText: {
    color: '#fff',
    fontSize: 15,
  },

  overlayContainer: {
    position: 'relative',
    top: 10,
    left: 10,
    right: 10,
    zIndex: 1000,
    backgroundColor: 'rgba(255, 255, 255, 0.6)',
    padding: 10,
    borderRadius: 8,
    width: '60%',
  },
  pickerContainer: {
    borderColor: '#626211',
    borderWidth: 1,
    borderRadius: 5,
    marginBottom: 10,
  },

  areaText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#626211',
  },

  buttonContainer: {
    flex: 1,
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    alignItems: 'flex-end',
    marginBottom: 5,
  },
  btn: {
    width: '28%',
    height: 40,
    backgroundColor: '#626211',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 20,
  },
  textbtn: {
    color: 'white',
    fontSize: 12,
  },
  markFieldButton: {
    width: '50%',
    height: 35,
    backgroundColor: '#626211',
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: 500,
  },


  label: {
    marginTop: 30,
    color: 'black',
    fontSize: 16,
    fontWeight: 'bold',
    alignSelf: 'center',
  },
  value: {
    color: 'black',
    fontSize: 12,
    fontWeight: 'normal',
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-evenly',
    marginTop: 25,

  },
  picker: {
    height: 50,
    width: 200,
    borderWidth: 1,
    borderColor: '#626211',
    borderRadius: 5,
    marginBottom: 10,
    color: 'black',
  },
  closeButton: {
    marginTop: 35,
    padding: 10,
    backgroundColor: '#626211',
    borderRadius: 5,
    alignSelf: 'center',
  },
  buttonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  modalContainer: { flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'rgba(0,0,0,0.5)' },
  modalContent: { backgroundColor: 'white', padding: 20, borderRadius: 10, width: '80%', justifyContent: 'center' },
  modalTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 10 },
  inputs: { borderWidth: 1, borderColor: 'gray', padding: 10, width: '100%', borderRadius: 5, marginBottom: 10 },
  saveBtn: { backgroundColor: 'green', padding: 10, borderRadius: 5, alignItems: 'center', },
  cancelBtn: { backgroundColor: 'red', padding: 10, borderRadius: 5, alignItems: 'center' },
});