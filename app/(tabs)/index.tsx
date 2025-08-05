import { Ionicons } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { Alert, RefreshControl, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Colors } from '@/constants/Colors';
import { useAppContext } from '@/contexts/AppContext';
import { useColorScheme } from '@/hooks/useColorScheme';
import { Project } from '@/types/index';

export default function ProjectsScreen() {
  const colorScheme = useColorScheme();
  const router = useRouter();
  const { projects, addProject, updateProject, deleteProject, getProjectAnalytics, isLoading } = useAppContext();
  const [showAddForm, setShowAddForm] = useState(false);
  const [showEditForm, setShowEditForm] = useState(false);
  const [editingProject, setEditingProject] = useState<Project | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [newProject, setNewProject] = useState({
    name: '',
    clientName: '',
    cost: '',
  });
  const [editProject, setEditProject] = useState({
    name: '',
    clientName: '',
    cost: '',
  });

  const onRefresh = React.useCallback(() => {
    setRefreshing(true);
    // Simulate refresh - in real app, you might reload data
    setTimeout(() => setRefreshing(false), 1000);
  }, []);

  const handleAddProject = () => {
    if (!newProject.name.trim() || !newProject.clientName.trim() || !newProject.cost) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const cost = parseFloat(newProject.cost);
    if (isNaN(cost) || cost <= 0) {
      Alert.alert('Error', 'Please enter a valid cost');
      return;
    }

    addProject({
      name: newProject.name.trim(),
      clientName: newProject.clientName.trim(),
      cost,
    });

    setNewProject({ name: '', clientName: '', cost: '' });
    setShowAddForm(false);
  };

  const handleDeleteProject = (project: Project) => {
    Alert.alert(
      'Delete Project',
      `Are you sure you want to delete "${project.name}"? This will also delete all associated expenses.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteProject(project.id) },
      ]
    );
  };

  const handleEditProject = (project: Project) => {
    setEditingProject(project);
    setEditProject({
      name: project.name,
      clientName: project.clientName,
      cost: project.cost.toString(),
    });
    setShowEditForm(true);
  };

  const handleUpdateProject = () => {
    if (!editingProject || !editProject.name.trim() || !editProject.clientName.trim() || !editProject.cost) {
      Alert.alert('Error', 'Please fill in all fields');
      return;
    }

    const cost = parseFloat(editProject.cost);
    if (isNaN(cost) || cost <= 0) {
      Alert.alert('Error', 'Please enter a valid cost');
      return;
    }

    updateProject(editingProject.id, {
      name: editProject.name.trim(),
      clientName: editProject.clientName.trim(),
      cost,
    });

    setEditingProject(null);
    setEditProject({ name: '', clientName: '', cost: '' });
    setShowEditForm(false);
  };

  const renderProjectCard = (project: Project) => {
    const analytics = getProjectAnalytics(project.id);
    const progressPercentage = project.cost > 0 ? (analytics.totalExpenses / project.cost) * 100 : 0;

    return (
      <TouchableOpacity
        key={project.id}
        style={[styles.projectCard, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}
        onPress={() => router.push(`/project/${project.id}`)}
        activeOpacity={0.85}
      >
        <View style={styles.projectHeader}>
          <View style={styles.projectInfo}>
            <Text style={[styles.projectName, { color: Colors[colorScheme ?? 'light'].text }]}>
              {project.name}
            </Text>
            <Text style={[styles.clientName, { color: Colors[colorScheme ?? 'light'].icon }]}>
              {project.clientName}
            </Text>
          </View>
          <View style={styles.actionButtons}>
            <TouchableOpacity
              onPress={(e) => { e.stopPropagation(); handleEditProject(project); }}
              style={styles.editButton}
            >
              <Ionicons name="pencil-outline" size={18} color="#4CAF50" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={(e) => { e.stopPropagation(); handleDeleteProject(project); }}
              style={styles.deleteButton}
            >
              <Ionicons name="trash-outline" size={18} color="#ff4444" />
            </TouchableOpacity>
          </View>
        </View>

        <View style={styles.projectStats}>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: Colors[colorScheme ?? 'light'].icon }]}>Budget</Text>
            <Text style={[styles.statValue, { color: Colors[colorScheme ?? 'light'].tint }]}>
              ₹{project.cost.toLocaleString()}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: Colors[colorScheme ?? 'light'].icon }]}>Spent</Text>
            <Text style={[styles.statValue, { color: '#ff9800' }]}>
              ₹{analytics.totalExpenses.toLocaleString()}
            </Text>
          </View>
          <View style={styles.statItem}>
            <Text style={[styles.statLabel, { color: Colors[colorScheme ?? 'light'].icon }]}>Remaining</Text>
            <Text style={[
              styles.statValue,
              { color: analytics.remainingBalance >= 0 ? '#4CAF50' : '#f44336' }
            ]}>
              ₹{analytics.remainingBalance.toLocaleString()}
            </Text>
          </View>
        </View>

        <View style={styles.progressContainer}>
          <View style={styles.progressBar}>
            <View 
              style={[
                styles.progressFill, 
                { 
                  width: `${Math.min(progressPercentage, 100)}%`,
                  backgroundColor: progressPercentage > 100 ? '#f44336' : Colors[colorScheme ?? 'light'].tint
                }
              ]} 
            />
          </View>
          <Text style={[styles.progressText, { color: Colors[colorScheme ?? 'light'].icon }]}>
            {progressPercentage.toFixed(1)}% used
          </Text>
        </View>

        <View style={styles.expenseCount}>
          <Ionicons name="receipt-outline" size={16} color={Colors[colorScheme ?? 'light'].icon} />
          <Text style={[styles.expenseCountText, { color: Colors[colorScheme ?? 'light'].icon }]}>
            {analytics.expenseCount} expenses
          </Text>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
        <View style={styles.loadingContainer}>
          <Text style={[styles.loadingText, { color: Colors[colorScheme ?? 'light'].text }]}>
            Loading projects...
          </Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
      {/* Header */}
      <View style={[styles.header, { backgroundColor: Colors[colorScheme ?? 'light'].tint }]}>
        <View style={styles.headerContent}>
          <Text style={styles.headerTitle}>Projects</Text>
          <Text style={styles.headerSubtitle}>
            {projects.length} project{projects.length !== 1 ? 's' : ''}
          </Text>
        </View>
        <TouchableOpacity 
          style={styles.addButton} 
          onPress={() => setShowAddForm(true)}
        >
          <Ionicons name="add" size={24} color="white" />
        </TouchableOpacity>
      </View>

      {/* Projects List */}
      <ScrollView 
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {projects.length === 0 ? (
          <View style={styles.emptyContainer}>
            <Ionicons name="build-outline" size={64} color={Colors[colorScheme ?? 'light'].icon} />
            <Text style={[styles.emptyTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
              No Projects Yet
            </Text>
            <Text style={[styles.emptySubtitle, { color: Colors[colorScheme ?? 'light'].icon }]}>
              Tap the + button to add your first project
            </Text>
          </View>
        ) : (
          <View style={styles.projectsList}>
            {projects.map(renderProjectCard)}
          </View>
        )}
      </ScrollView>

      {/* Add Project Modal */}
      {showAddForm && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
            <Text style={[styles.modalTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
              Add New Project
            </Text>
            
            <TextInput
              style={[styles.input, { 
                borderColor: Colors[colorScheme ?? 'light'].icon,
                color: Colors[colorScheme ?? 'light'].text,
                backgroundColor: Colors[colorScheme ?? 'light'].background
              }]}
              placeholder="Project name"
              placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
              value={newProject.name}
              onChangeText={(text) => setNewProject({ ...newProject, name: text })}
            />
            
            <TextInput
              style={[styles.input, { 
                borderColor: Colors[colorScheme ?? 'light'].icon,
                color: Colors[colorScheme ?? 'light'].text,
                backgroundColor: Colors[colorScheme ?? 'light'].background
              }]}
              placeholder="Client name"
              placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
              value={newProject.clientName}
              onChangeText={(text) => setNewProject({ ...newProject, clientName: text })}
            />
            
            <TextInput
              style={[styles.input, { 
                borderColor: Colors[colorScheme ?? 'light'].icon,
                color: Colors[colorScheme ?? 'light'].text,
                backgroundColor: Colors[colorScheme ?? 'light'].background
              }]}
              placeholder="Project cost"
              placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
              value={newProject.cost}
              onChangeText={(text) => setNewProject({ ...newProject, cost: text })}
              keyboardType="numeric"
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]} 
                onPress={() => setShowAddForm(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.addModalButton]} 
                onPress={handleAddProject}
              >
                <Text style={styles.addModalButtonText}>Add Project</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}

      {/* Edit Project Modal */}
      {showEditForm && editingProject && (
        <View style={styles.modalOverlay}>
          <View style={[styles.modal, { backgroundColor: Colors[colorScheme ?? 'light'].background }]}>
            <Text style={[styles.modalTitle, { color: Colors[colorScheme ?? 'light'].text }]}>
              Edit Project
            </Text>
            
            <TextInput
              style={[styles.input, { 
                borderColor: Colors[colorScheme ?? 'light'].icon,
                color: Colors[colorScheme ?? 'light'].text,
                backgroundColor: Colors[colorScheme ?? 'light'].background
              }]}
              placeholder="Project name"
              placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
              value={editProject.name}
              onChangeText={(text) => setEditProject({ ...editProject, name: text })}
            />
            
            <TextInput
              style={[styles.input, { 
                borderColor: Colors[colorScheme ?? 'light'].icon,
                color: Colors[colorScheme ?? 'light'].text,
                backgroundColor: Colors[colorScheme ?? 'light'].background
              }]}
              placeholder="Client name"
              placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
              value={editProject.clientName}
              onChangeText={(text) => setEditProject({ ...editProject, clientName: text })}
            />
            
            <TextInput
              style={[styles.input, { 
                borderColor: Colors[colorScheme ?? 'light'].icon,
                color: Colors[colorScheme ?? 'light'].text,
                backgroundColor: Colors[colorScheme ?? 'light'].background
              }]}
              placeholder="Project cost"
              placeholderTextColor={Colors[colorScheme ?? 'light'].icon}
              value={editProject.cost}
              onChangeText={(text) => setEditProject({ ...editProject, cost: text })}
              keyboardType="numeric"
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={[styles.modalButton, styles.cancelButton]} 
                onPress={() => setShowEditForm(false)}
              >
                <Text style={styles.cancelButtonText}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.modalButton, styles.addModalButton]} 
                onPress={handleUpdateProject}
              >
                <Text style={styles.addModalButtonText}>Update Project</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      )}
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    fontWeight: '500',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 15,
    elevation: 4,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  headerContent: {
    flex: 1,
  },
  headerTitle: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    marginBottom: 2,
  },
  headerSubtitle: {
    color: 'white',
    fontSize: 14,
    opacity: 0.9,
  },
  addButton: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  scrollView: {
    flex: 1,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
    marginTop: 100,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    marginTop: 16,
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    textAlign: 'center',
    lineHeight: 24,
  },
  projectsList: {
    padding: 20,
  },
  projectCard: {
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 3.84,
  },
  projectHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 12,
  },
  projectInfo: {
    flex: 1,
  },
  projectName: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 4,
  },
  clientName: {
    fontSize: 14,
  },
  actionButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  editButton: {
    padding: 6,
  },
  deleteButton: {
    padding: 8,
  },
  projectStats: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  statItem: {
    alignItems: 'center',
    flex: 1,
  },
  statLabel: {
    fontSize: 12,
    marginBottom: 4,
  },
  statValue: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  progressContainer: {
    marginBottom: 12,
  },
  progressBar: {
    height: 6,
    backgroundColor: '#e0e0e0',
    borderRadius: 3,
    marginBottom: 8,
  },
  progressFill: {
    height: '100%',
    borderRadius: 3,
  },
  progressText: {
    fontSize: 12,
    textAlign: 'center',
  },
  expenseCount: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
  },
  expenseCountText: {
    fontSize: 12,
    marginLeft: 4,
  },
  modalOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.5)',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
  },
  modal: {
    width: '85%',
    padding: 20,
    borderRadius: 12,
    elevation: 5,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.25,
    shadowRadius: 3.84,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 20,
    textAlign: 'center',
  },
  input: {
    borderWidth: 1,
    borderRadius: 8,
    padding: 12,
    marginBottom: 15,
    fontSize: 16,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
    marginHorizontal: 5,
  },
  cancelButton: {
    backgroundColor: '#f5f5f5',
  },
  cancelButtonText: {
    color: '#666',
    fontWeight: '500',
  },
  addModalButton: {
    backgroundColor: '#0a7ea4',
  },
  addModalButtonText: {
    color: 'white',
    fontWeight: '500',
  },
});
